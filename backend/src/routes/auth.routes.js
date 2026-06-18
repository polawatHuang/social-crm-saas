const router = require('express').Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { avatarUpload } = require('../middleware/upload');
const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.getMe);

// Update profile
router.patch('/profile', authenticate, async (req, res) => {
  try {
    const { name, email } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { name, email },
      select: { id: true, name: true, email: true, avatarUrl: true },
    });
    return success(res, user);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

// Upload avatar
router.post('/avatar', authenticate, avatarUpload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return error(res, 'No file uploaded', 400);
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:4000';
    const avatarUrl = `${backendUrl}/uploads/avatars/${req.file.filename}`;
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { avatarUrl },
      select: { id: true, name: true, email: true, avatarUrl: true },
    });
    return success(res, user);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

module.exports = router;
