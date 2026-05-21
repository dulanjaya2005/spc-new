const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
const {
  createRecipe,
  getAllRecipes,
  getRecipeById,
  updateRecipe,
  deleteRecipe
} = require('../controllers/RecipeController');

router.post('/create', authMiddleware, createRecipe);
router.get('/', authMiddleware, getAllRecipes);
router.get('/:id', authMiddleware, getRecipeById);
router.put('/:id', authMiddleware, updateRecipe);
router.delete('/:id', authMiddleware, deleteRecipe);

module.exports = router;
