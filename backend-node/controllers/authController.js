const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret_key_123', {
        expiresIn: '30d',
    });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.registerUser = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        if (!name || !email || !phone || !password) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        const userExists = await User.findOne({ email });

        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({
            name,
            email,
            phone,
            password
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                token: generateToken(user._id)
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        let errorMessage = 'Server error during registration';
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            errorMessage = messages.join(', ');
        }
        res.status(500).json({ message: errorMessage, error: error.message });
    }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Please provide email and password' });
        }

        // Check for user email and explicitly select password field
        const user = await User.findOne({ email }).select('+password');

        if (user && (await user.matchPassword(password))) {
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                token: generateToken(user._id)
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error during login', error: error.message });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
exports.getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (user) {
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                addressText: user.addressText,
                houseFlat: user.houseFlat,
                area: user.area,
                landmark: user.landmark,
                city: user.city,
                state: user.state,
                pincode: user.pincode,
                latitude: user.latitude,
                longitude: user.longitude
            });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching profile', error: error.message });
    }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (user) {
            if (req.body.email && req.body.email !== user.email) {
                const emailExists = await User.findOne({ email: req.body.email });
                if (emailExists) {
                    return res.status(400).json({ message: 'Email already exists' });
                }
                user.email = req.body.email;
            }

            if (req.body.name !== undefined) user.name = req.body.name;
            if (req.body.phone !== undefined) user.phone = req.body.phone;
            if (req.body.password) user.password = req.body.password;
            if (req.body.addressText !== undefined) user.addressText = req.body.addressText;
            if (req.body.houseFlat !== undefined) user.houseFlat = req.body.houseFlat;
            if (req.body.area !== undefined) user.area = req.body.area;
            if (req.body.landmark !== undefined) user.landmark = req.body.landmark;
            if (req.body.city !== undefined) user.city = req.body.city;
            if (req.body.state !== undefined) user.state = req.body.state;
            if (req.body.pincode !== undefined) user.pincode = req.body.pincode;
            if (req.body.latitude !== undefined) user.latitude = req.body.latitude;
            if (req.body.longitude !== undefined) user.longitude = req.body.longitude;

            const updatedUser = await user.save();

            res.json({
                _id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
                phone: updatedUser.phone,
                addressText: updatedUser.addressText,
                houseFlat: updatedUser.houseFlat,
                area: updatedUser.area,
                landmark: updatedUser.landmark,
                city: updatedUser.city,
                state: updatedUser.state,
                pincode: updatedUser.pincode,
                latitude: updatedUser.latitude,
                longitude: updatedUser.longitude
            });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        let errorMessage = 'Server error updating profile';
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            errorMessage = messages.join(', ');
        }
        res.status(500).json({ message: errorMessage, error: error.message });
    }
};
