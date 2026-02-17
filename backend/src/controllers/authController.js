const User = require('../models/User');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/jwt');
const {
  sendSuccess,
  sendCreated,
  sendError,
  sendUnauthorized,
} = require('../utils/response');

/**
 * POST /api/auth/register
 * Register a new user
 */
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return sendError(res, 'Email already registered', 409);
    }

    // Create user (password is hashed via pre-save hook)
    const user = await User.create({ name, email, password });

    // Generate tokens
    const accessToken = generateAccessToken(user._id);
    const { token: refreshToken, expiresAt } = generateRefreshToken(user._id);

    // Store refresh token
    await User.findByIdAndUpdate(user._id, {
      $push: {
        refreshTokens: {
          token: refreshToken,
          expiresAt,
        },
      },
      lastLogin: new Date(),
    });

    return sendCreated(
      res,
      {
        user: user.toPublicJSON(),
        accessToken,
        refreshToken,
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      },
      'Registration successful'
    );
  } catch (error) {
    console.error('Register error:', error);
    return sendError(res, error.message || 'Registration failed', 500);
  }
};

/**
 * POST /api/auth/login
 * Login with email and password
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user with password field
    const user = await User.findByEmailWithPassword(email.toLowerCase());
    if (!user) {
      // Generic message to prevent user enumeration
      return sendUnauthorized(res, 'Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return sendUnauthorized(res, 'Invalid email or password');
    }

    // Generate tokens
    const accessToken = generateAccessToken(user._id);
    const { token: refreshToken, expiresAt } = generateRefreshToken(user._id);

    // Clean up expired refresh tokens and add new one
    const now = new Date();
    await User.findByIdAndUpdate(user._id, {
      $pull: { refreshTokens: { expiresAt: { $lt: now } } },
      lastLogin: new Date(),
    });

    await User.findByIdAndUpdate(user._id, {
      $push: {
        refreshTokens: {
          token: refreshToken,
          expiresAt,
        },
      },
    });

    return sendSuccess(
      res,
      {
        user: user.toPublicJSON(),
        accessToken,
        refreshToken,
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      },
      'Login successful'
    );
  } catch (error) {
    console.error('Login error:', error);
    return sendError(res, 'Login failed', 500);
  }
};

/**
 * POST /api/auth/refresh
 * Refresh access token using refresh token
 */
const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return sendUnauthorized(res, 'Refresh token required');
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      return sendUnauthorized(res, 'Invalid refresh token');
    }

    if (decoded.type !== 'refresh') {
      return sendUnauthorized(res, 'Invalid token type');
    }

    // Check if refresh token exists in DB (prevents token reuse after logout)
    const user = await User.findOne({
      _id: decoded.userId,
      isActive: true,
      'refreshTokens.token': token,
      'refreshTokens.expiresAt': { $gt: new Date() },
    });

    if (!user) {
      return sendUnauthorized(res, 'Refresh token revoked or expired');
    }

    // Generate new access token (optionally rotate refresh token)
    const newAccessToken = generateAccessToken(user._id);

    return sendSuccess(
      res,
      {
        accessToken: newAccessToken,
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      },
      'Token refreshed'
    );
  } catch (error) {
    console.error('Refresh token error:', error);
    return sendError(res, 'Token refresh failed', 500);
  }
};

/**
 * POST /api/auth/logout
 * Logout and revoke refresh token
 */
const logout = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;

    if (token && req.userId) {
      // Remove this specific refresh token
      await User.findByIdAndUpdate(req.userId, {
        $pull: { refreshTokens: { token } },
      });
    }

    return sendSuccess(res, {}, 'Logged out successfully');
  } catch (error) {
    console.error('Logout error:', error);
    return sendError(res, 'Logout failed', 500);
  }
};

/**
 * POST /api/auth/logout-all
 * Logout from all devices (revoke all refresh tokens)
 */
const logoutAll = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, {
      $set: { refreshTokens: [] },
    });

    return sendSuccess(res, {}, 'Logged out from all devices');
  } catch (error) {
    return sendError(res, 'Logout failed', 500);
  }
};

module.exports = { register, login, refreshToken, logout, logoutAll };
