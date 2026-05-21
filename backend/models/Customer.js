const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Customer name is required'],
    trim: true

  },
  mobile: {
    type: String,
    required: [true, 'Mobile number is required'],
    unique: true, // Phone number එකෙන් ඉක්මනින් customer සෙවීමට index එකක් සෑදේ
    trim: true
  },

  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  address: {
    type: String,
    trim: true
  },
  outstandingBalance: {
    type: Number,
    default: 0 // ණය මුදල් එකතු වන තැන
  },
  loyaltyPoints: {
    type: Number,
    default: 0 // හැම checkout එකකදීම එකතු වන ලකුණු
  },
  status: {
    type: String,
    enum: ['active', 'blacklisted'], // ඕනෑවට වඩා ණය වුවහොත් blacklist කිරීමට
    default: 'active'
  },
  purchaseHistory: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sales' // පාරිභෝගිකයාගේ පෙර මිලදී ගැනීම් (Sales Invoices) references
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Customer', customerSchema);