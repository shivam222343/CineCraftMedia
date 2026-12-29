import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { getIsMongoConnected } from '../config/db.js';
import { isEmailApprovedAsync } from '../services/notificationService.js';

export const requireAuth = async (req, res, next) => {
  try {
    let token = null;

    // Check Authorization Header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.cinecraft_token) {
      token = req.cookies.cinecraft_token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token missing. Please sign in via Google OAuth.',
      });
    }

    const jwtSecret = process.env.JWT_SECRET || 'super_secret_jwt_key_cinecraft_2026_change_in_production';
    const decoded = jwt.verify(token, jwtSecret);
    const decodedEmail = (decoded.email || '').toLowerCase().trim();

    // Resolve user safely whether token id is a Mongo ObjectId or synthetic offline id
    let user = null;
    if (getIsMongoConnected()) {
      try {
        if (decoded.id && mongoose.Types.ObjectId.isValid(String(decoded.id))) {
          user = await User.findById(decoded.id);
        }
        if (!user && decodedEmail) {
          user = await User.findOne({ email: decodedEmail });
        }
      } catch {
        user = null;
      }
    }

    if (!user) {
      user = decoded;
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'User account not found.' });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Admin account is deactivated. Please contact an administrator.',
      });
    }

    // Durable RBAC check: ALLOWED_ADMIN_EMAILS, DB approved admin User, DB AccessRequest, or disk store
    const userEmail = (user.email || decodedEmail || '').toLowerCase().trim();
    const isApproved = await isEmailApprovedAsync(userEmail);

    if (!isApproved) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Email ${user.email || decodedEmail} is not authorized. An active administrator must approve access.`,
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token.',
      error: error.message,
    });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'superadmin')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Requires Admin privileges.',
    });
  }
  next();
};
