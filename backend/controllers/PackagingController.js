const Inventory = require('../models/Inventory');
const PackagingMaterial = require('../models/PackagingMaterial');
const PackagingJob = require('../models/PackagingJob');

// Pack Bulk Product (Bulk to Packets Conversion)
const packBulkProduct = async (req, res) => {
  const {
    bulkProductId,          // ID of bulk spicy powder in Inventory
    packetProductId,        // ID of retail packet product in Inventory
    emptyPacketMaterialId,  // ID of the packaging bag/bottle in PackagingMaterial (optional)
    packetSizeGrams,        // Size: 100, 200, or 500
    packetCount             // Number of packets to pack
  } = req.body;

  try {
    // 1. Calculate weight in kg (e.g. 100g * 50 packets = 5kg bulk needed)
    const totalWeightNeededKg = (packetSizeGrams * packetCount) / 1000;

    // 2. Validate bulk product template and retrieve its code
    const bulkItemTemplate = await Inventory.findById(bulkProductId);
    if (!bulkItemTemplate) {
      return res.status(404).json({ msg: 'Bulk product template not found in Inventory' });
    }

    // Get all available unexpired batches for this bulk product code
    const bulkBatches = await Inventory.find({
      code: bulkItemTemplate.code,
      quantity: { $gt: 0 },
      $or: [
        { expiryDate: { $gt: new Date() } },
        { expiryDate: { $exists: false } },
        { expiryDate: null }
      ]
    }).sort({ purchaseDate: 1 });

    const totalAvailableBulk = bulkBatches.reduce((sum, batch) => sum + batch.quantity, 0);

    if (totalAvailableBulk < totalWeightNeededKg) {
      return res.status(400).json({
        msg: `Insufficient bulk stock. Needed: ${totalWeightNeededKg}kg, Available (Non-expired): ${totalAvailableBulk}kg`
      });
    }

    // 3. Validate packaging material stock
    let packagingMaterial;
    if (emptyPacketMaterialId) {
      packagingMaterial = await PackagingMaterial.findById(emptyPacketMaterialId);
    } else {
      packagingMaterial = await PackagingMaterial.findOne();
    }

    if (packagingMaterial && packagingMaterial.quantity < packetCount) {
      return res.status(400).json({
        msg: `Insufficient empty packaging bags. Needed: ${packetCount}, Available: ${packagingMaterial.quantity}`
      });
    }

    const packetProduct = await Inventory.findById(packetProductId);
    if (!packetProduct) {
      return res.status(404).json({ msg: 'Retail packet inventory record not found' });
    }

    // 4. Perform FIFO stock deduction on Bulk Product and calculate exact cost contribution
    let remainingBulkNeeded = totalWeightNeededKg;
    let bulkCostContribution = 0;
    let latestExpiryDate = null;

    for (const batch of bulkBatches) {
      if (remainingBulkNeeded <= 0) break;

      if (batch.quantity >= remainingBulkNeeded) {
        bulkCostContribution += remainingBulkNeeded * batch.unitPrice;
        batch.quantity -= remainingBulkNeeded;
        batch.costPrice = batch.quantity * batch.unitPrice;
        await batch.save();
        
        if (batch.expiryDate) {
          latestExpiryDate = batch.expiryDate;
        }
        remainingBulkNeeded = 0;
      } else {
        bulkCostContribution += batch.quantity * batch.unitPrice;
        remainingBulkNeeded -= batch.quantity;
        batch.quantity = 0;
        batch.costPrice = 0;
        await batch.save();
        
        if (batch.expiryDate) {
          latestExpiryDate = batch.expiryDate;
        }
      }
    }

    // Deduct packaging bags
    let bagCostContribution = 0;
    if (packagingMaterial) {
      packagingMaterial.quantity -= packetCount;
      await packagingMaterial.save();
      bagCostContribution = packagingMaterial.costPrice * packetCount;
    }

    // 5. Cost Tracking & Calculations
    const totalPackingBatchCost = bagCostContribution + bulkCostContribution;

    // 6. Increase packet stock & update cost price
    packetProduct.quantity += packetCount;
    // Calculate new average unit cost including batch packing cost
    packetProduct.costPrice = (packetProduct.quantity * packetProduct.unitPrice) + totalPackingBatchCost;
    
    // Carry over the expiry date of the bulk product to the packets
    if (latestExpiryDate) {
      packetProduct.expiryDate = latestExpiryDate;
    }
    
    await packetProduct.save();

    // 7. Save PackagingJob record
    const job = new PackagingJob({
      bulkProductId,
      bulkProductName: bulkItemTemplate.name,
      packetProductId,
      packetProductName: packetProduct.name,
      packetSizeGrams,
      packetCount,
      totalWeightUsed: totalWeightNeededKg,
      costBreakdown: {
        costPerPacket: totalPackingBatchCost / packetCount,
        totalCost: totalPackingBatchCost
      }
    });
    await job.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('stock:update');
    }

    res.status(200).json({
      msg: 'Packaging completed successfully. Stocks and costs calculated.',
      details: {
        bulkDeductedKg: totalWeightNeededKg,
        bagsDeducted: packagingMaterial ? packetCount : 0,
        packetsAdded: packetCount,
        batchPackingCost: totalPackingBatchCost,
        expiryDate: packetProduct.expiryDate
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

const createPackagingMaterial = async (req, res) => {
  const { code, name, quantity, costPrice, minStockAlertLevel } = req.body;
  try {
    const material = new PackagingMaterial({ code, name, quantity, costPrice, minStockAlertLevel });
    await material.save();
    res.status(201).json({ msg: 'Packaging Material added successfully', material });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

const getPackagingMaterials = async (req, res) => {
  try {
    const materials = await PackagingMaterial.find();
    res.status(200).json(materials);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

const getPackagingJobs = async (req, res) => {
  try {
    const jobs = await PackagingJob.find().sort({ createdAt: -1 });
    res.status(200).json(jobs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
  packBulkProduct,
  createPackagingMaterial,
  getPackagingMaterials,
  getPackagingJobs
};
