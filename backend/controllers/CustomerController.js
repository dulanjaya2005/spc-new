const Customer = require('../models/Customer');
const { check, validationResult } = require('express-validator');

// Get all customer items
const index = async (req, res) => {
    try {
        const customer = await Customer.find();
        res.status(200).json(customer);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Create a new customer
const create = async (req, res) => {
    const { name, phone } = req.body;

    // Validate input
    // const errors = validationResult(req);
    // if (!errors.isEmpty()) {
    //     return res.status(400).json({ errors: errors.array() });
    // }

    try {
        // Create new customer
        const customer = new Customer({
            name,
            phone
        });

        await customer.save();
        res.status(201).json({ msg: 'Customer added successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

module.exports = { index, create };
