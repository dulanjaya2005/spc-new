const Inventory = require('../models/Inventory');
const { check, validationResult } = require('express-validator');

// Get all inventory items
const index = async (req, res) => {
    try {
        const inventory = await Inventory.find().sort({ code: -1 });
        res.status(200).json(inventory);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Get a single inventory item by ID
const show = async (req, res) => {
    try {
        const id = req.params.id; 
        const item = await Inventory.findById(id);
        if (!item) {
            return res.status(404).json({ msg: 'Inventory item not found' });
        }
        res.status(200).json(item);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Create a new inventory item
const create = async (req, res) => {
    const { code, name, description, unitPrice, quantity, purchaseDate, expiryDate } = req.body;

    // Validate input
    // const errors = validationResult(req);
    // if (!errors.isEmpty()) {
    //     return res.status(400).json({ errors: errors.array() });
    // }

    try {
        // Create new inventory item
        const item = new Inventory({
            code,
            name,
            description,
            costPrice: quantity * unitPrice,
            initialQty: quantity,
            unitPrice,
            quantity,
            purchaseDate,
            expiryDate
        });

        await item.save();
        res.status(201).json({ msg: 'Inventory item added successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// update an existing inventory item
const update = async (req, res) => {
    const { code, name, description, costPrice, unitPrice, quantity, initialQty, purchaseDate, expiryDate } = req.body;
    const id = req.params.id;

    // Validate input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        // Find and update the inventory item
        const item = await Inventory.findByIdAndUpdate(id, {
            code,
            name,
            description,
            costPrice: unitPrice * initialQty,
            unitPrice,
            quantity,
            purchaseDate,
            expiryDate
        }, { new: true });

        if (!item) {
            return res.status(404).json({ msg: 'Inventory item not found' });
        }

        res.status(200).json(item);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Delete an inventory item
const remove = async (req, res) => {
    try {
        const id = req.params.id; 
        const item = await Inventory.findByIdAndDelete(id);
        if (!item) {
            return res.status(404).json({ msg: 'Inventory item not found' });
        }
        res.status(200).json({ msg: 'Inventory item deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

module.exports = { index, show, create, update, remove };