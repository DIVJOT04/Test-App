const User = require('../models/User');
const { verifyAccessToken, extractTokenFromHeader } = require('../utils/jwt');
const { sendUnauthorized, sendForbidden } = require('../utils/response');

/**
 * Authentication middleware - validates JWT token
 */
const authenticate = async (req, res, next) => {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);

    if (!token) {
      return sendUnauthorized(res, 'Access token is required');
    }

    // Verify the token
    const decoded = verifyAccessToken(token);

    if (decoded.type !== 'access') {
      return sendUnauthorized(res, 'Invalid token type');
    }

    // Fetch user from database to ensure they still exist and are active
    const user = await User.findById(decoded.userId).select('-password -refreshTokens');

    if (!user) {
      return sendUnauthorized(res, 'User not found');
    }

    if (!user.isActive) {
      return sendUnauthorized(res, 'Account has been deactivated');
    }

    // Attach user to request object
    req.user = user;
    req.userId = user._id.toString();
    next();
  } catch (error) {
    if (error.message.includes('expired')) {
      return sendUnauthorized(res, 'Access token has expired');
    }
    return sendUnauthorized(res, 'Invalid access token');
  }
};

/**
 * Authorization middleware - checks user role
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendUnauthorized(res, 'Authentication required');
    }

    if (!roles.includes(req.user.role)) {
      return sendForbidden(res, 'Insufficient permissions');
    }

    next();
  };
};

/**
 * Optional auth - attaches user if token provided, continues either way
 */
const optionalAuth = async (req, res, next) => {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);

    if (token) {
      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.userId).select('-password -refreshTokens');
      if (user && user.isActive) {
        req.user = user;
        req.userId = user._id.toString();
      }
    }
  } catch (error) {
    // Silently continue without user
  }
  next();
};

module.exports = { authenticate, authorize, optionalAuth };
