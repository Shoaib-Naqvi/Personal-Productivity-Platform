const Joi = require('joi');

const postSchema = Joi.object({
    title: Joi.string().max(100).required(),
    content: Joi.string().required(),
    tags: Joi.array().items(Joi.string()).optional(),
});

const commentSchema = Joi.object({
    content: Joi.string().max(500).required(),
    parent: Joi.string().optional() // Parent comment ID
});

module.exports = {
    postSchema,
    commentSchema
};
