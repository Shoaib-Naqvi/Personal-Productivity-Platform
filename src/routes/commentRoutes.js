const express = require('express');
const { deleteComment } = require('../controllers/blogController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);

router.delete('/:id', deleteComment);

module.exports = router;
