const ErrorResponse = require('../utils/errorHandler');
const { successResponse } = require('../utils/apiResponse');
const User = require('../models/User');
const { registerSchema, loginSchema, updateDetailsSchema, passwordSchema } = require('../utils/validators');

// @desc      Register user
// @route     POST /api/v1/auth/register
// @access    Public
exports.register = async (req, res, next) => {
    try {
        const { error } = registerSchema.validate(req.body);
        if (error) {
            return next(new ErrorResponse(error.details[0].message, 400));
        }

        const { name, email, password, role } = req.body;

        // Create user
        const user = await User.create({
            name,
            email,
            password,
            role,
        });

        sendTokenResponse(user, 201, res);
    } catch (err) {
        if (err.code === 11000) {
            return next(new ErrorResponse('Email already exists', 400));
        }
        next(err);
    }
};

// @desc      Login user
// @route     POST /api/v1/auth/login
// @access    Public
exports.login = async (req, res, next) => {
    try {
        const { error } = loginSchema.validate(req.body);
        if (error) {
            return next(new ErrorResponse(error.details[0].message, 400));
        }

        const { email, password } = req.body;

        // Validate email & password
        if (!email || !password) {
            return next(new ErrorResponse('Please provide an email and password', 400));
        }

        // Check for user
        const user = await User.findOne({ email }).select('+password');

        if (!user) {
            return next(new ErrorResponse('Invalid credentials', 401));
        }

        // Check if password matches
        const isMatch = await user.matchPassword(password);

        if (!isMatch) {
            return next(new ErrorResponse('Invalid credentials', 401));
        }

        sendTokenResponse(user, 200, res);
    } catch (err) {
        next(err);
    }
};

// @desc      Log user out / clear cookie
// @route     GET /api/v1/auth/logout
// @access    Private
exports.logout = async (req, res, next) => {
    // Client should discard token
    successResponse(res, 200, 'Logged out successfully');
};

// @desc      Get current logged in user
// @route     GET /api/v1/auth/profile
// @access    Private
exports.getMe = async (req, res, next) => {
    const user = await User.findById(req.user.id);
    successResponse(res, 200, 'User profile', user);
};

// @desc      Update user details
// @route     PUT /api/v1/auth/profile
// @access    Private
exports.updateDetails = async (req, res, next) => {
    const { error } = updateDetailsSchema.validate(req.body);
    if (error) {
        return next(new ErrorResponse(error.details[0].message, 400));
    }

    const fieldsToUpdate = {
        name: req.body.name,
        email: req.body.email,
    };

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
        new: true,
        runValidators: true,
    });

    successResponse(res, 200, 'User details updated', user);
};

// @desc      Refresh Token (Simple Implementation)
// @route     POST /api/v1/auth/refresh-token
// @access    Public
exports.refreshToken = async (req, res, next) => {
    // Ideally verify verifyRefreshToken here
    // For now we assume if they have a valid formatted token we re-issue
    // Real world: separate secret, database check
    successResponse(res, 200, 'To be implemented properly with separate secret');
};

// @desc      Get all users
// @route     GET /api/v1/auth/admin/users
// @access    Private/Admin
exports.getUsers = async (req, res, next) => {
    try {
        const users = await User.find();
        successResponse(res, 200, 'All users', users);
    } catch (err) {
        next(err);
    }
};

// @desc      Update user (Admin)
// @route     PUT /api/v1/auth/admin/users/:id
// @access    Private/Admin
exports.updateUser = async (req, res, next) => {
    try {
        const user = await User.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });
        if (!user) return next(new ErrorResponse('User not found', 404));
        successResponse(res, 200, 'User updated', user);
    } catch (err) {
        next(err);
    }
}


// Helper function to get token from model, create cookie and send response
const sendTokenResponse = (user, statusCode, res) => {
    // Create token
    const token = user.getSignedJwtToken();

    const options = {
        expires: new Date(
            Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000
        ),
        httpOnly: true,
    };

    if (process.env.NODE_ENV === 'production') {
        options.secure = true;
    }

    res
        .status(statusCode)
        // .cookie('token', token, options) // Optional: If using cookies
        .json({
            success: true,
            token,
            data: user,
        });
};
