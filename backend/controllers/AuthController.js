const User = require("../models/User");
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { check, validationResult } = require('express-validator');

// Validation middleware
const loginValidation = [
    check('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
    check('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];
const registerValidation = [
    check('firstName').not().isEmpty().trim().escape().withMessage('First Name is required'),
    check('phoneNumber').not().isEmpty().trim().escape().withMessage('Phone Number is required'),
    check('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
    check('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    check('role').not().isEmpty().trim().escape().withMessage('Role is required'),
]; 

// Register a new user (Staff Creation)
const register = async (req, res) => {
    // Validate user input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    
    const { firstName, lastName, phoneNumber, email, password, role } = req.body;

    try {
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ msg: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        user = new User({
            firstName,
            lastName,
            phoneNumber,
            email,
            password: hashedPassword,
            role,
        });

        await user.save();
        res.status(201).json({
            msg: 'Staff member registered successfully',
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phoneNumber: user.phoneNumber,
                role: user.role
            }
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server error');
    }
}

// Get all staff users
const getStaff = async (req, res) => {
    try {
        const staff = await User.find({}, '-password').sort({ createdAt: -1 });
        res.status(200).json(staff);
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server error');
    }
};

// Update a staff member's role or details
const updateStaff = async (req, res) => {
    const { firstName, lastName, phoneNumber, role, email } = req.body;
    try {
        let user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        if (firstName) user.firstName = firstName;
        if (lastName !== undefined) user.lastName = lastName;
        if (phoneNumber) user.phoneNumber = phoneNumber;
        if (role) user.role = role;
        if (email) user.email = email;

        await user.save();
        res.status(200).json({
            msg: 'Staff member updated successfully',
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phoneNumber: user.phoneNumber,
                role: user.role
            }
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server error');
    }
};

// Remove a staff member
const deleteStaff = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        // Prevent admin from deleting themselves
        if (user.id === req.user.id) {
            return res.status(400).json({ msg: 'Admins cannot delete their own account' });
        }

        await User.findByIdAndDelete(req.params.id);
        res.status(200).json({ msg: 'Staff member removed successfully' });
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server error');
    }
};



// Login a user
const login = async (req, res) => {

    // Validate user input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    try {
        let user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ msg: 'Invalid Login Credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Invalid Login Credentials' });
        }

        const payload = {
            user: {
                id: user.id,
                role: user.role,
                name: `${user.firstName} ${user.lastName}`,
            },
        };

        jwt.sign(payload, process.env.JWT_SECRET, (err, token) => {
            if (err) throw err;
            res.json({
                token,
                user: {
                    id: user.id,
                    role: user.role,
                    name: `${user.firstName} ${user.lastName}`,
                    email: user.email
                }
            });
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server error');
    }
}

module.exports = { login, loginValidation, registerValidation, register, getStaff, updateStaff, deleteStaff };