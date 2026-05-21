const User = require("../models/User");
const bcrypt = require('bcryptjs');
const { check, validationResult } = require('express-validator');

// Get all users
const index = async (req, res) => {
    try {
        const users = await User.find().select('-password'); // Exclude password from the response
        res.status(200).json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Get a user by id
const show = async (req, res) => {
    try {
        const userId = req.user.id; // Assuming user ID is stored in req.user by authentication middleware
        const user = await User.findById(userId).select('-password'); // Exclude password from the response
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }
        res.status(200).json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Create a new user
const create = async (req, res) => {
    const { firstName, lastName, phoneNumber, email, password, role } = req.body;

    // Validate input
    // const errors = validationResult(req);
    // if (!errors.isEmpty()) {
    //     return res.status(400).json({ errors: errors.array() });
    // }

    try {
        // Check if user already exists
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ msg: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        user = new User({
            firstName,
            lastName,
            phoneNumber,
            email,
            password: hashedPassword,
            role,
        });

        // Save user to database
        await user.save();
        res.status(201).json({ msg: 'User created successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

module.exports = { index, show, create }