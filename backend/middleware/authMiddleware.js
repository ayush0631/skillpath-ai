import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const protect = async (req, res, next) => {
  let token = req.cookies.jwt;

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.userId).select('-password');
      if (!req.user) {
        res.status(401);
        throw new Error('Not authorized, user not found');
      }
      if (req.user.isActive === false) {
        res.status(401);
        throw new Error('Not authorized, account is deactivated');
      }
      if ((decoded.tokenVersion ?? 0) !== (req.user.tokenVersion ?? 0)) {
        res.status(401);
        throw new Error('Not authorized, session expired');
      }
      next();
    } catch (error) {
      const isJwtError = ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name);
      if (isJwtError) {
        res.status(401);
        throw new Error('Not authorized, token failed');
      }
      throw error;
    }
  } else {
    res.status(401);
    throw new Error('Not authorized, no token');
  }
};

const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403);
    throw new Error('Not authorized as an admin');
  }
};

export { protect, admin };
