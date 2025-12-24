const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const { errorResponse } = require('./utils/apiResponse');
const ErrorResponse = require('./utils/errorHandler');

// Route files
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const blogRoutes = require('./routes/blogRoutes');
const commentRoutes = require('./routes/commentRoutes');

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Logging
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Mount routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/posts', blogRoutes);
app.use('/api/v1/comments', commentRoutes);

// 404 handler
app.use('*', (req, res, next) => {
    next(new ErrorResponse(`Route not found: ${req.originalUrl}`, 404));
});

// Global Error Handler
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Server Error';

    // Log error for dev
    console.error(err.stack);

    errorResponse(res, statusCode, message, process.env.NODE_ENV === 'development' ? err.stack : null);
});

module.exports = app;
