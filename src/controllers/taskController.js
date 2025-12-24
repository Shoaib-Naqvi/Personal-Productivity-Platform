const ErrorResponse = require('../utils/errorHandler');
const { successResponse } = require('../utils/apiResponse');
const Task = require('../models/Task');
const { taskSchema } = require('../utils/taskValidators');

// @desc      Get all tasks (with filtering, sorting, pagination)
// @route     GET /api/v1/tasks
// @access    Private (User sees own, Admin sees all? Prompt: "Users can only manage their own tasks unless admin")
//            Usually GET /tasks returns own tasks. Admin can see all via separate route or param?
//            Prompt: "Admin can manage all users (view, update roles, delete)" - that's for users.
//            "Task assignment ... (admin only)".
//            "Users can only manage their own tasks unless admin".
//            I'll let Admin see ALL tasks, User see OWN tasks.
exports.getTasks = async (req, res, next) => {
    try {
        let query;

        // Copy req.query
        const reqQuery = { ...req.query };

        // Fields to exclude
        const removeFields = ['select', 'sort', 'page', 'limit', 'search'];
        removeFields.forEach((param) => delete reqQuery[param]);

        // Create query string for operators ($gt, $gte, etc)
        let queryStr = JSON.stringify(reqQuery);
        queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, (match) => `$${match}`);

        // Base Query
        let filter = JSON.parse(queryStr);

        // If request has search (text search)
        if (req.query.search) {
            filter.$text = { $search: req.query.search };
        }

        // Role based filtering
        if (req.user.role !== 'admin') {
            filter.user = req.user.id;
        }

        query = Task.find(filter);

        // Select Fields
        if (req.query.select) {
            const fields = req.query.select.split(',').join(' ');
            query = query.select(fields);
        }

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
        const endIndex = page * limit;
        const total = await Task.countDocuments(filter);

        query = query.skip(startIndex).limit(limit);

        // Execute query
        const tasks = await query;

        // Pagination result
        const pagination = {};

        if (endIndex < total) {
            pagination.next = {
                page: page + 1,
                limit,
            };
        }

        if (startIndex > 0) {
            pagination.prev = {
                page: page - 1,
                limit,
            };
        }

        res.status(200).json({
            success: true,
            count: tasks.length,
            pagination,
            data: tasks,
        });
    } catch (err) {
        next(err);
    }
};

// @desc      Get single task
// @route     GET /api/v1/tasks/:id
// @access    Private
exports.getTask = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id).populate('user', 'name email');

        if (!task) {
            return next(new ErrorResponse(`No task with the id of ${req.params.id}`, 404));
        }

        // Make sure user is task owner or admin
        if (task.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
            return next(new ErrorResponse(`User ${req.user.id} is not authorized to access this task`, 401));
        }

        successResponse(res, 200, 'Task found', task);
    } catch (err) {
        next(err);
    }
};

// @desc      Create new task
// @route     POST /api/v1/tasks
// @access    Private
exports.createTask = async (req, res, next) => {
    try {
        const { error } = taskSchema.validate(req.body);
        if (error) {
            return next(new ErrorResponse(error.details[0].message, 400));
        }

        // Add user to body
        req.body.user = req.user.id;

        const task = await Task.create(req.body);

        successResponse(res, 201, 'Task created', task);
    } catch (err) {
        next(err);
    }
};

// @desc      Update task
// @route     PUT /api/v1/tasks/:id
// @access    Private
exports.updateTask = async (req, res, next) => {
    try {
        const { error } = taskSchema.validate(req.body);
        if (error) {
            return next(new ErrorResponse(error.details[0].message, 400));
        }

        let task = await Task.findById(req.params.id);

        if (!task) {
            return next(new ErrorResponse(`No task with the id of ${req.params.id}`, 404));
        }

        // Make sure user is task owner or admin
        if (task.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return next(new ErrorResponse(`User ${req.user.id} is not authorized to update this task`, 401));
        }

        task = await Task.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        });

        successResponse(res, 200, 'Task updated', task);
    } catch (err) {
        next(err);
    }
};

// @desc      Delete task
// @route     DELETE /api/v1/tasks/:id
// @access    Private
exports.deleteTask = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return next(new ErrorResponse(`No task with the id of ${req.params.id}`, 404));
        }

        // Make sure user is task owner or admin
        if (task.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return next(new ErrorResponse(`User ${req.user.id} is not authorized to delete this task`, 401));
        }

        await task.deleteOne();

        successResponse(res, 200, 'Task deleted', {});
    } catch (err) {
        next(err);
    }
};

// @desc      Assign task to user
// @route     PUT /api/v1/tasks/:id/assign
// @access    Private/Admin
exports.assignTask = async (req, res, next) => {
    try {
        const { userId } = req.body;
        if (!userId) return next(new ErrorResponse('Please provide userId to assign to', 400));

        let task = await Task.findById(req.params.id);
        if (!task) return next(new ErrorResponse(`No task with the id of ${req.params.id}`, 404));

        task.user = userId;
        await task.save();

        successResponse(res, 200, 'Task assigned to new user', task);
    } catch (err) {
        next(err);
    }
}
