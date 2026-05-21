const MixerBatch = require('../models/MixerBatch');
const Recipe = require('../models/Recipe');
const Inventory = require('../models/Inventory');

// Helper function to auto-generate a unique batch number
const generateBatchNumber = async () => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
  
  // Find count of batches created today to make unique sequence
  const startOfDay = new Date(today.setHours(0, 0, 0, 0));
  const endOfDay = new Date(today.setHours(23, 59, 59, 999));

  const count = await MixerBatch.countDocuments({
    createdAt: {
      $gte: startOfDay,
      $lte: endOfDay
    }
  });

  const seq = String(count + 1).padStart(4, '0');
  return `BATCH-${dateStr}-${seq}`;
};

// FIFO Deduction Algorithm
const deductStockFIFO = async (rawMaterialId, totalQuantityNeeded) => {
  const rawMaterialItem = await Inventory.findById(rawMaterialId);
  if (!rawMaterialItem) {
    throw new Error(`Raw material with ID ${rawMaterialId} not found in Inventory`);
  }

  // purchaseDate: 1 (පැරණිතම බඩු මුලින්ම), කල් ඉකුත් නොවූ batches පමණක් (expiryDate > today or no expiry)
  const stockBatches = await Inventory.find({
    code: rawMaterialItem.code,
    quantity: { $gt: 0 },
    $or: [
      { expiryDate: { $gt: new Date() } },
      { expiryDate: { $exists: false } },
      { expiryDate: null }
    ]
  }).sort({ purchaseDate: 1 });

  let remainingNeeded = totalQuantityNeeded;
  const materialsUsed = [];

  for (const batch of stockBatches) {
    if (remainingNeeded <= 0) break;

    if (batch.quantity >= remainingNeeded) {
      materialsUsed.push({
        inventoryItem: batch._id,
        quantityDeducted: remainingNeeded,
        purchaseDate: batch.purchaseDate,
        expiryDate: batch.expiryDate,
        unitPrice: batch.unitPrice
      });
      batch.quantity -= remainingNeeded;
      batch.costPrice = batch.quantity * batch.unitPrice;
      await batch.save();
      remainingNeeded = 0;
    } else {
      materialsUsed.push({
        inventoryItem: batch._id,
        quantityDeducted: batch.quantity,
        purchaseDate: batch.purchaseDate,
        expiryDate: batch.expiryDate,
        unitPrice: batch.unitPrice
      });
      remainingNeeded -= batch.quantity;
      batch.quantity = 0;
      batch.costPrice = 0;
      await batch.save();
    }
  }

  if (remainingNeeded > 0) {
    throw new Error(`Insufficient non-expired stock for raw material ${rawMaterialItem.name} (${rawMaterialItem.code}). Still missing: ${remainingNeeded}kg`);
  }

  return materialsUsed;
};

// 1. Create Production Batch (Checks availability, uses FIFO deduction, sets Draft)
const createBatch = async (req, res) => {
  const { recipeId, productionQuantity } = req.body;

  try {
    // 1. Validate Recipe
    const recipe = await Recipe.findById(recipeId);
    if (!recipe) {
      return res.status(404).json({ msg: 'Recipe not found' });
    }

    if (recipe.status !== 'ACTIVE') {
      return res.status(400).json({ msg: 'Cannot produce from a DRAFT recipe. Activate it first.' });
    }

    // 2. Validate Ingredient stocks in real-time (Raw Material Validation)
    // Scale ingredients required based on the productionQuantity requested
    const scaleFactor = productionQuantity / recipe.expectedOutputWeight;

    for (const ingredient of recipe.ingredients) {
      const neededQty = ingredient.quantityRequired * scaleFactor;
      
      const rawMatItem = await Inventory.findById(ingredient.rawMaterial);
      if (!rawMatItem) {
        return res.status(404).json({ msg: `Ingredient raw material ID ${ingredient.rawMaterial} not found` });
      }

      const stockSummary = await Inventory.aggregate([
        {
          $match: {
            code: rawMatItem.code,
            quantity: { $gt: 0 },
            $or: [
              { expiryDate: { $gt: new Date() } },
              { expiryDate: { $exists: false } },
              { expiryDate: null }
            ]
          }
        },
        {
          $group: {
            _id: '$code',
            totalAvailable: { $sum: '$quantity' }
          }
        }
      ]);

      const availableQty = stockSummary.length > 0 ? stockSummary[0].totalAvailable : 0;

      if (availableQty < neededQty) {
        return res.status(400).json({
          msg: `Insufficient stock for raw material: ${rawMatItem.name} (${rawMatItem.code}). Needed: ${neededQty}kg, Available (Non-expired): ${availableQty}kg`
        });
      }
    }

    // 3. Auto-generate batch number
    const batchNumber = await generateBatchNumber();

    // 4. Perform automatic inventory deduction (FIFO)
    const rawMaterialsUsed = [];
    for (const ingredient of recipe.ingredients) {
      const neededQty = ingredient.quantityRequired * scaleFactor;
      const deductedBatches = await deductStockFIFO(ingredient.rawMaterial, neededQty);
      rawMaterialsUsed.push(...deductedBatches);
    }

    // 5. Calculate default expiry date (e.g. 1 year from manufacturing date)
    const manufacturingDate = new Date();
    const expiryDate = new Date();
    expiryDate.setFullYear(manufacturingDate.getFullYear() + 1); // Default to 1 year shelf life

    const batch = new MixerBatch({
      batchNumber,
      recipe: recipeId,
      status: 'DRAFT',
      rawMaterialsUsed,
      expectedOutput: productionQuantity,
      manufacturingDate,
      expiryDate
    });

    await batch.save();
    res.status(201).json({ msg: 'Production Batch created in DRAFT status. Stock deducted via FIFO successfully', batch });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: error.message || 'Server error' });
  }
};

// 2. Complete Batch (Increases Finished Product Stock automatically & sets status to FINISHED)
const completeBatch = async (req, res) => {
  const { actualOutput, expiryDate } = req.body; // Can optionally overwrite batch expiry date
  const batchId = req.params.id;

  try {
    const batch = await MixerBatch.findById(batchId).populate('recipe');
    if (!batch) {
      return res.status(404).json({ msg: 'Production batch not found' });
    }

    if (batch.status !== 'DRAFT') {
      return res.status(400).json({ msg: `Batch is already in ${batch.status} status` });
    }

    // Finished Product record එක Inventory එකෙන් ලබා ගැනීම
    const finishedProduct = await Inventory.findById(batch.recipe.finishedProduct);
    if (!finishedProduct) {
      return res.status(404).json({ msg: 'Finished product inventory record not found in Inventory' });
    }

    // Finished product stock එක real-time වැඩි කිරීම
    finishedProduct.quantity += actualOutput;
    finishedProduct.costPrice = finishedProduct.quantity * finishedProduct.unitPrice;
    
    // Set expiry date of finished product batch
    if (expiryDate) {
      batch.expiryDate = new Date(expiryDate);
    }
    finishedProduct.expiryDate = batch.expiryDate; // Record the batch expiry on the inventory item
    
    await finishedProduct.save();
    
    batch.actualOutput = actualOutput;
    batch.status = 'FINISHED';
    await batch.save();

    res.status(200).json({ msg: 'Production batch completed. Finished product stock updated in real-time.', batch });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

// 3. Cancel Batch (DRAFT status rollback mechanism)
const cancelBatch = async (req, res) => {
  const batchId = req.params.id;

  try {
    const batch = await MixerBatch.findById(batchId);
    if (!batch) {
      return res.status(404).json({ msg: 'Production batch not found' });
    }

    if (batch.status !== 'DRAFT') {
      return res.status(400).json({ msg: `Only DRAFT batches can be cancelled. Current status: ${batch.status}` });
    }

    // Refund raw material quantities back to their exact batches
    for (const material of batch.rawMaterialsUsed) {
      const invItem = await Inventory.findById(material.inventoryItem);
      if (invItem) {
        invItem.quantity += material.quantityDeducted;
        invItem.costPrice = invItem.quantity * invItem.unitPrice;
        await invItem.save();
      }
    }

    batch.status = 'CANCELLED';
    await batch.save();

    res.status(200).json({ msg: 'Production batch cancelled. Ingredients refunded back to inventory.', batch });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

const getAllBatches = async (req, res) => {
  try {
    const batches = await MixerBatch.find()
      .populate({
        path: 'recipe',
        populate: { path: 'finishedProduct', select: 'code name' }
      });
    res.status(200).json(batches);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

const getBatchById = async (req, res) => {
  try {
    const batch = await MixerBatch.findById(req.params.id)
      .populate({
        path: 'recipe',
        populate: { path: 'finishedProduct', select: 'code name' }
      });
    if (!batch) {
      return res.status(404).json({ msg: 'Production batch not found' });
    }
    res.status(200).json(batch);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
  createBatch,
  completeBatch,
  cancelBatch,
  getAllBatches,
  getBatchById
};
