const Joi = require('joi');

const taskSchema = Joi.object({
    title: Joi.string().max(50).required(),
    description: Joi.string().max(500).required(),
    status: Joi.string().valid('pending', 'in-progress', 'completed'),
    dueDate: Joi.date(),
    priority: Joi.string().valid('low', 'medium', 'high'),
});

module.exports = {
    taskSchema,
};
