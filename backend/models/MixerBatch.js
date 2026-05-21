const mongoose = require('mongoose');

const mixerBatchSchema = new mongoose.Schema({
  batchNumber: {
    type: String,
    required: true,
    unique: true
  },
  recipe: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Recipe',
    required: true
  },
  status: {
    type: String,
    enum: ['DRAFT', 'FINISHED', 'CANCELLED'],
    default: 'DRAFT'
  },
  rawMaterialsUsed: [
    {
      inventoryItem: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Inventory',
        required: true
      },
      quantityDeducted: {
        type: Number,
        required: true
      },
      purchaseDate: {
        type: Date
      },
      expiryDate: {
        type: Date
      },
      unitPrice: {
        type: Number
      }
    }
  ],
  expectedOutput: {
    type: Number,
    required: true
  },
  actualOutput: {
    type: Number,
    default: 0
  },
  manufacturingDate: {
    type: Date,
    default: Date.now
  },
  expiryDate: {
    type: Date
  }
}, { timestamps: true });

module.exports = mongoose.model('MixerBatch', mixerBatchSchema);
