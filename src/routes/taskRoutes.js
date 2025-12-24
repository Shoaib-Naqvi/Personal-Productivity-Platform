const express = require('express');
const { getTasks, getTask, createTask, updateTask, deleteTask, assignTask } = require('../controllers/taskController');

const router = express.Router();

const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

router.use(protect);

router
    .route('/')
    .get(getTasks)
    .post(createTask);

router
    .route('/:id')
    .get(getTask)
    .put(updateTask)
    .delete(deleteTask);

router.put('/:id/assign', authorize('admin'), assignTask);

module.exports = router;
