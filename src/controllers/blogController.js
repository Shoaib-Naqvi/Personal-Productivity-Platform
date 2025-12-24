const ErrorResponse = require('../utils/errorHandler');
const { successResponse } = require('../utils/apiResponse');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const { postSchema, commentSchema } = require('../utils/blogValidators');

// @desc      Get all posts (filter by author, tags, date)
// @route     GET /api/v1/posts
// @access    Public
exports.getPosts = async (req, res, next) => {
    try {
        let query;
        const reqQuery = { ...req.query };
        const removeFields = ['select', 'sort', 'page', 'limit', 'search', 'tags', 'author'];
        removeFields.forEach((param) => delete reqQuery[param]);

        let queryStr = JSON.stringify(reqQuery);
        queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, (match) => `$${match}`);
        let filter = JSON.parse(queryStr);

        // Filter by author
        if (req.query.author) {
            filter.author = req.query.author;
        }

        // Filter by tags
        if (req.query.tags) {
            filter.tags = { $in: req.query.tags.split(',') };
        }

        // If request has search (text search)
        if (req.query.search) {
            // Assuming we might want text search too, though prompt didn't explicitly ask for text search on blog, 
            // just "Filter posts by author, date, tags". But "Search tasks by title/description" was explicit for Task.
            // I'll add text search for Blog too if Title text index exists? 
            // I haven't added text index to Post. I'll skip text search for now to stick to requirements.
        }

        query = Post.find(filter).populate('author', 'name');

        // Sort
        if (req.query.sort) {
            const sortBy = req.query.sort.split(',').join(' ');
            query = query.sort(sortBy);
        } else {
            query = query.sort('-createdAt');
        }

        // Pagination
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const startIndex = (page - 1) * limit;
        const total = await Post.countDocuments(filter);

        query = query.skip(startIndex).limit(limit);

        const posts = await query;

        res.status(200).json({
            success: true,
            count: posts.length,
            data: posts
        });
    } catch (err) {
        next(err);
    }
};

// @desc      Get single post by Slug
// @route     GET /api/v1/posts/:slug
// @access    Public
exports.getPost = async (req, res, next) => {
    try {
        const post = await Post.findOne({ slug: req.params.slug }).populate('author', 'name');

        if (!post) {
            return next(new ErrorResponse(`Post not found`, 404));
        }

        // Get comments
        constcomments = await Comment.find({ post: post._id })
            .populate('user', 'name')
            .sort('-createdAt');

        // Get likes count
        const likesCount = await Like.countDocuments({ post: post._id });

        // Check if current user liked it (if logged in? Endpoint is public usually? 
        // Requirement "Blog/CMS System" usually implies public read.
        // I'll return basics.

        // Convert to object to attach extras
        const postObj = post.toObject();
        postObj.comments = commentsObj = await Comment.find({ post: post._id }).populate('user', 'name'); // Re-fetch? No I just fetched.
        // Let's structuring response
        postObj.comments = commentsObj;
        postObj.likes = likesCount;

        successResponse(res, 200, 'Post found', postObj);
    } catch (err) {
        next(err);
    }
};

// @desc      Create post
// @route     POST /api/v1/posts
// @access    Private
exports.createPost = async (req, res, next) => {
    try {
        const { error } = postSchema.validate(req.body);
        if (error) {
            return next(new ErrorResponse(error.details[0].message, 400));
        }

        req.body.author = req.user.id; // Set author

        const post = await Post.create(req.body);

        successResponse(res, 201, 'Post created', post);
    } catch (err) {
        if (err.code === 11000) {
            return next(new ErrorResponse('Duplicate slug or title results in duplicate slug', 400));
        }
        next(err);
    }
}

// @desc      Update post
// @route     PUT /api/v1/posts/:slug
// @access    Private
exports.updatePost = async (req, res, next) => {
    try {
        let post = await Post.findOne({ slug: req.params.slug });
        if (!post) return next(new ErrorResponse('Post not found', 404));

        // Check ownership
        if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
            return next(new ErrorResponse('Not authorized', 401));
        }

        // We do not allow updating slug usually as it breaks URLs, but if title changes slug might change?
        // Post pre-save hook handles slug on 'isModified("title")'.
        // So `findByIdAndUpdate` bypasses pre-save hooks usually!
        // I need to use `save()` to trigger hooks or slug updates manually.
        // Or I can opt not to update slug.
        // Let's use `save()` pattern.

        // Merge body params
        if (req.body.title) post.title = req.body.title;
        if (req.body.content) post.content = req.body.content;
        if (req.body.tags) post.tags = req.body.tags;

        await post.save();

        successResponse(res, 200, 'Post updated', post);
    } catch (err) {
        next(err);
    }
}

// @desc      Delete post
// @route     DELETE /api/v1/posts/:slug
// @access    Private
exports.deletePost = async (req, res, next) => {
    try {
        const post = await Post.findOne({ slug: req.params.slug });
        if (!post) return next(new ErrorResponse('Post not found', 404));

        if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
            return next(new ErrorResponse('Not authorized', 401));
        }

        await post.deleteOne();
        // Delete comments/likes? 
        await Comment.deleteMany({ post: post._id });
        await Like.deleteMany({ post: post._id });

        successResponse(res, 200, 'Post deleted');
    } catch (err) {
        next(err);
    }
}

// @desc      Add comment
// @route     POST /api/v1/posts/:slug/comments
// @access    Private
exports.addComment = async (req, res, next) => {
    try {
        const { error } = commentSchema.validate(req.body);
        if (error) return next(new ErrorResponse(error.details[0].message, 400));

        const post = await Post.findOne({ slug: req.params.slug });
        if (!post) return next(new ErrorResponse('Post not found', 404));

        const comment = await Comment.create({
            content: req.body.content,
            post: post._id,
            user: req.user.id,
            parent: req.body.parent || null
        });

        successResponse(res, 201, 'Comment added', comment);
    } catch (err) {
        next(err);
    }
}

// @desc      Delete comment
// @route     DELETE /api/v1/comments/:id
// @access    Private
exports.deleteComment = async (req, res, next) => {
    try {
        const comment = await Comment.findById(req.params.id);
        if (!comment) return next(new ErrorResponse('Comment not found', 404));

        // Check ownership (Comment owner or Admin? Post owner too?)
        // Usually comment owner or admin.
        if (comment.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return next(new ErrorResponse('Not authorized', 401));
        }

        await comment.deleteOne();
        successResponse(res, 200, 'Comment deleted');
    } catch (err) {
        next(err);
    }
}

// @desc      Like post
// @route     POST /api/v1/posts/:slug/like
// @access    Private
exports.likePost = async (req, res, next) => {
    try {
        const post = await Post.findOne({ slug: req.params.slug });
        if (!post) return next(new ErrorResponse('Post not found', 404));

        // Check if already liked
        const exists = await Like.findOne({ post: post._id, user: req.user.id });
        if (exists) return next(new ErrorResponse('Post already liked', 400));

        await Like.create({
            post: post._id,
            user: req.user.id
        });

        successResponse(res, 200, 'Post liked');
    } catch (err) {
        next(err);
    }
}

// @desc      Unlike post
// @route     DELETE /api/v1/posts/:slug/like
// @access    Private
exports.unlikePost = async (req, res, next) => {
    try {
        const post = await Post.findOne({ slug: req.params.slug });
        if (!post) return next(new ErrorResponse('Post not found', 404));

        const like = await Like.findOne({ post: post._id, user: req.user.id });
        if (!like) return next(new ErrorResponse('Post not liked yet', 400));

        await like.deleteOne();

        successResponse(res, 200, 'Post unliked');
    } catch (err) {
        next(err);
    }
}
