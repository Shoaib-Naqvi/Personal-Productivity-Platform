const express = require('express');
const { register, login, logout, getMe, updateDetails, getUsers, updateUser} = require('../controllers/authController');

const router = express.Router();

const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

router.post('/register', register);
router.post('/login', login);
router.post('/refresh-token', require('../controllers/authController').refreshToken);
router.post('/logout', logout);
router.get('/profile', protect, getMe);
router.put('/profile', protect, updateDetails);

// Admin routes
router.use('/admin', protect, authorize('admin'));
router.get('/admin/users', getUsers);
router.put('/admin/users/:id', updateUser);

module.exports = router;
