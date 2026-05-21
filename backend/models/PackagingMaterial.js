const mongoose = require('mongoose');

const packagingMaterialSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    default: 0
  },
  costPrice: {
    type: Number, // Cost per unit (e.g. 5.00 LKR per bag)
    required: true
  },
  minStockAlertLevel: {
    type: Number,
    required: true,
    default: 50 // Trigger alert when stock falls below this level
  }
}, { timestamps: true });

module.exports = mongoose.model('PackagingMaterial', packagingMaterialSchema);
