const Inventory = require('../models/Inventory');
const PackagingMaterial = require('../models/PackagingMaterial');

// 1. Near Expiry Alerts (items expiring in 30 days)
const getNearExpiryAlerts = async (req, res) => {
  try {
    const today = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(today.getDate() + 30);

    const items = await Inventory.find({
      expiryDate: {
        $gte: today,
        $lte: thirtyDaysFromNow
      },
      quantity: { $gt: 0 }
    });

    res.status(200).json(items);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

// 2. Expired Stock Alerts
const getExpiredStock = async (req, res) => {
  try {
    const today = new Date();
    const expiredItems = await Inventory.find({
      expiryDate: { $lt: today },
      quantity: { $gt: 0 }
    });

    res.status(200).json(expiredItems);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

// 3. Low Raw Material, Low Finished Product, and Low Packaging Alerts
const getLowStockAlerts = async (req, res) => {
  try {
    const allLowStock = await Inventory.find({
      $expr: {
        $lte: ["$quantity", { $ifNull: ["$minStockAlertLevel", 10] }]
      }
    });

    // Code prefix: e.g. "RAW-" for raw materials, "BLK-" or "PKT-" for finished products
    const lowRawMaterials = allLowStock.filter(item => item.code && item.code.startsWith('RAW'));
    const lowFinishedProducts = allLowStock.filter(item => item.code && !item.code.startsWith('RAW'));

    const lowPackaging = await PackagingMaterial.find({
      $expr: {
        $lte: ["$quantity", "$minStockAlertLevel"]
      }
    });

    res.status(200).json({
      lowRawMaterials,
      lowFinishedProducts,
      lowPackaging
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
  getNearExpiryAlerts,
  getExpiredStock,
  getLowStockAlerts
};
