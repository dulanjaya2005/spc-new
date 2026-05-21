const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema({
  finishedProduct: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inventory', // Finished bulk product in inventory (e.g. Bulk Chili Powder)
    required: true,
    unique: true
  },
  name: {
    type: String, // Recipe Name (e.g. "Chicken Curry Powder")
    required: true
  },
  status: {
    type: String,
    enum: ['DRAFT', 'ACTIVE'],
    default: 'DRAFT',
    required: true
  },
  ingredients: [
    {
      rawMaterial: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Inventory', // Raw materials ID in inventory collection
        required: true
      },
      quantityRequired: {
        type: Number, // Standard amount needed in kg/units
        required: true
      }
    }
  ],
  expectedOutputWeight: {
    type: Number, // Expected bulk output weight
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Recipe', recipeSchema);
