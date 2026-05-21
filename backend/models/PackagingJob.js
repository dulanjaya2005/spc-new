const mongoose = require('mongoose');

const PackagingJobSchema = new mongoose.Schema({
  bulkProductId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inventory',
    required: true
  },
  bulkProductName: {
    type: String,
    required: true
  },
  packetProductId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inventory',
    required: true
  },
  packetProductName: {
    type: String,
    required: true
  },
  packetSizeGrams: {
    type: Number,
    required: true
  },
  packetCount: {
    type: Number,
    required: true
  },
  totalWeightUsed: {
    type: Number,
    required: true
  },
  costBreakdown: {
    costPerPacket: { type: Number },
    totalCost: { type: Number }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('PackagingJob', PackagingJobSchema);
