const mongoose = require('mongoose');

const salesSchema = new mongoose.Schema({
    invoiceNo: {
        type: Number,
        required: true,
        unique: true,
    },
    cart : {
        type : Array,
        required: true,
    },
    customer: {
        type: Object,
        required: true,
    },
    imei: {
        type: String,
    },
    finalTotal: {
        type: Number,
        required: true,
    },
    paymentMethod: {
        type: String,
        required: true,
    },
    total: {
        type: Number,
        required: true,
    },
    user:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    status: {
        type: String,
        enum: ['completed', 'pending', 'returned'],
        default: 'completed',
    }
},{ timestamps: true });

module.exports = mongoose.model('Sales', salesSchema);
