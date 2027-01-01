const express = require('express');
const { login, getMe, logout } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { loginLimiter } = require('../middleware/rateLimitMiddleware');
const { handleValidationErrors } = require('../middleware/validationMiddleware');
const { loginValidator } = require('../validators/authValidator');

const router = express.Router();

router.post('/login', loginLimiter, loginValidator, handleValidationErrors, login);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

module.exports = router;
