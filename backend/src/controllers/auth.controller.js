const authService = require('../services/auth.service');
const { success, error } = require('../utils/response');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const register = async (req, res) => {
  try {
    const result = await authService.register(req.body);
    res.cookie('refreshToken', result.refreshToken, COOKIE_OPTIONS);
    return success(res, { accessToken: result.accessToken, user: result.user, workspace: result.workspace }, 201);
  } catch (err) {
    return error(res, err.message, err.status || 500);
  }
};

const login = async (req, res) => {
  try {
    const deviceInfo = req.headers['user-agent'];
    const result = await authService.login({ ...req.body, deviceInfo });
    res.cookie('refreshToken', result.refreshToken, COOKIE_OPTIONS);
    return success(res, { accessToken: result.accessToken, user: result.user, workspace: result.workspace });
  } catch (err) {
    return error(res, err.message, err.status || 500);
  }
};

const refreshToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) return error(res, 'No refresh token', 401);
    const result = await authService.refresh(token);
    res.cookie('refreshToken', result.refreshToken, COOKIE_OPTIONS);
    return success(res, { accessToken: result.accessToken });
  } catch (err) {
    return error(res, err.message, err.status || 500);
  }
};

const logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    await authService.logout(token);
    res.clearCookie('refreshToken');
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const getMe = async (req, res) => {
  try {
    const data = await authService.getMe(req.user.userId);
    return success(res, data);
  } catch (err) {
    return error(res, err.message, err.status || 500);
  }
};

module.exports = { register, login, refreshToken, logout, getMe };
