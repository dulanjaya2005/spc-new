const Expenses = require('../models/Expenses');
const User = require('../models/User');
const { check, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');

// Get all expenses
const index = async (req, res) => {
    try {
        let expenses = await Expenses.find().lean();

        // Set user name for each expense user column by using user id in user column
        for (let i = 0; i < expenses.length; i++) {
            const user = await User.findById(expenses[i].user).select('firstName');
            expenses[i].user = user ? user.firstName : 'Unknown User';
        }

        res.status(200).json(expenses);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Get a single expenses by ID
const show = async (req, res) => {
    try {
        const id = req.params.id; 
        const expense = await Expenses.findById(id);
        if (!expense) {
            return res.status(404).json({ msg: 'Expense not found' });
        }
        res.status(200).json(expense);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Create a new expense
const create = async (req, res) => {
    const { name, description, category, amount, paymentMethod } = req.body;
    const token = req?.header('Authorization')?.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Validate input
    // const errors = validationResult(req);
    // if (!errors.isEmpty()) {
    //     return res.status(400).json({ errors: errors.array() });
    // }

    try {
        // Create new expense
        const expense = new Expenses({
            name,
            description,
            category,
            amount,
            paymentMethod,
            user: decoded?.user?.id
        });

        await expense.save();
        res.status(201).json({ msg: 'Expense added successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// update an existing expense
const update = async (req, res) => {
    const { name, description, category, amount, paymentMethod } = req.body;
    const id = req.params.id;

    // Validate input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        // Find and update the expense
        const expense = await Expenses.findByIdAndUpdate(id, {
            name,
            description,
            category,
            amount,
            paymentMethod
        }, { new: true });

        if (!expense) {
            return res.status(404).json({ msg: 'Expense not found' });
        }

        res.status(200).json(expense);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Delete an expense
const remove = async (req, res) => {
    try {
        const id = req.params.id; 
        const expense = await Expenses.findByIdAndDelete(id);
        if (!expense) {
            return res.status(404).json({ msg: 'Expense not found' });
        }
        res.status(200).json({ msg: 'Expense deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

module.exports = { index, show, create, update, remove };