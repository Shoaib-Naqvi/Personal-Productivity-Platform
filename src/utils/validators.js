const Joi = require('joi');

const registerSchema = Joi.object({
    name: Joi.string().max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(50).required(),
    role: Joi.string().valid('user', 'admin').default('user'),
});

const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(50).required(),
});

const updateDetailsSchema = Joi.object({
    name: Joi.string().max(50),
    email: Joi.string().email(),
});

const passwordSchema = Joi.object({
    currentPassword: Joi.string().min(8).max(50).required(),
    newPassword: Joi.string().min(8).max(50).required(),
});

module.exports = {
    registerSchema,
    loginSchema,
    updateDetailsSchema,
    passwordSchema,
};
