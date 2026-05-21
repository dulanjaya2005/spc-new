const Recipe = require('../models/Recipe');
const Inventory = require('../models/Inventory');

// 1. Create a Finished Product Master (Save as Draft or Active)
const createRecipe = async (req, res) => {
  const { finishedProduct, name, status, ingredients, expectedOutputWeight } = req.body;

  try {
    // Validate finished product exists in Inventory
    const finishedProductExists = await Inventory.findById(finishedProduct);
    if (!finishedProductExists) {
      return res.status(404).json({ msg: 'Finished product inventory item not found' });
    }

    // Validate raw material availability (existence checks)
    for (const ingredient of ingredients) {
      const rawMat = await Inventory.findById(ingredient.rawMaterial);
      if (!rawMat) {
        return res.status(404).json({ msg: `Ingredient raw material with ID ${ingredient.rawMaterial} not found` });
      }
    }

    const newRecipe = new Recipe({
      finishedProduct,
      name,
      status: status || 'DRAFT',
      ingredients,
      expectedOutputWeight
    });

    await newRecipe.save();
    res.status(201).json({ msg: 'Finished Product Master (Recipe) created successfully', recipe: newRecipe });
  } catch (error) {
    console.error(error);
    if (error.code === 11000) {
      return res.status(400).json({ msg: 'A recipe already exists for this finished product' });
    }
    res.status(500).json({ msg: 'Server error' });
  }
};

// 2. Get all Finished Product Masters (with search and populate)
const getAllRecipes = async (req, res) => {
  const { search } = req.query;
  try {
    let query = {};
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const recipes = await Recipe.find(query)
      .populate('finishedProduct', 'code name description quantity')
      .populate('ingredients.rawMaterial', 'code name quantity unitPrice');

    res.status(200).json(recipes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

// 3. Get detailed view of a Product Master
const getRecipeById = async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id)
      .populate('finishedProduct', 'code name description quantity unitPrice')
      .populate('ingredients.rawMaterial', 'code name quantity unitPrice');
    
    if (!recipe) {
      return res.status(404).json({ msg: 'Finished Product Master not found' });
    }
    res.status(200).json(recipe);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

// 4. Edit Finished Product Master
const updateRecipe = async (req, res) => {
  const { name, status, ingredients, expectedOutputWeight } = req.body;
  try {
    if (ingredients) {
      for (const ingredient of ingredients) {
        const rawMat = await Inventory.findById(ingredient.rawMaterial);
        if (!rawMat) {
          return res.status(404).json({ msg: `Raw material ID ${ingredient.rawMaterial} not found` });
        }
      }
    }

    const updatedRecipe = await Recipe.findByIdAndUpdate(
      req.params.id,
      { name, status, ingredients, expectedOutputWeight },
      { new: true }
    );

    if (!updatedRecipe) {
      return res.status(404).json({ msg: 'Finished Product Master not found' });
    }

    res.status(200).json({ msg: 'Finished Product Master updated successfully', recipe: updatedRecipe });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

// 5. Delete Finished Product Master
const deleteRecipe = async (req, res) => {
  try {
    const deletedRecipe = await Recipe.findByIdAndDelete(req.params.id);
    if (!deletedRecipe) {
      return res.status(404).json({ msg: 'Finished Product Master not found' });
    }
    res.status(200).json({ msg: 'Finished Product Master deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
  createRecipe,
  getAllRecipes,
  getRecipeById,
  updateRecipe,
  deleteRecipe
};
