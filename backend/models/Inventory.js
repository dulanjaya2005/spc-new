const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  costPrice: {
    type: Number,
    required: true,
  },
  unitPrice: {
    type: Number,
    required: true,
  },
  initialQty: {
    type: Number,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
  },
  purchaseDate: {
    type: Date,
    required: true,
    index: true
  },
  expiryDate: {
    type: Date,
    index: true
  },
  minStockAlertLevel: {
    type: Number,
    default: 10, // Default to 10 if not set
  }
},{ timestamps: true });

module.exports = mongoose.model('Inventory', inventorySchema);