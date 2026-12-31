import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { getIsMongoConnected } from '../config/db.js';
import {
  isEmailApprovedAsync,
  createAccessRequest,
  getAccessRequestStatus,
  signPermanentAdminGrant,
} from '../services/notificationService.js';

// In-Memory credential store (for resilience across environments & offline fallback)
const userPasswordStore = new Map();
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@12345';

const signToken = (user) => {
  const jwtSecret = process.env.JWT_SECRET || 'super_secret_jwt_key_cinecraft_2026_change_in_production';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      name: user.name,
      role: user.role || 'admin',
    },
    jwtSecret,
    { expiresIn }
  );
};

const isProduction = process.env.NODE_ENV === 'production';

const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

const getPermanentGrantCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
  maxAge: 3650 * 24 * 60 * 60 * 1000,
});

export const googleCallback = async (req, res) => {
  const clientUrl =
    req.oauthClientUrl ||
    (
      process.env.CLIENT_URL ||
      (isProduction ? 'https://cinecraftmedia.in' : 'http://localhost:5173')
    ).replace(/\/+$/, '');
  try {
    const user = req.user;
    if (!user) {
      return res.redirect(`${clientUrl}/admin/login?error=auth_failed`);
    }

    const userEmail = (user.email || '').toLowerCase().trim();
    const token = signToken(user);
    const permanentGrantToken = signPermanentAdminGrant(userEmail);

    // Set HTTP-Only Session + Permanent Admin Proof Cookies
    res.cookie('cinecraft_token', token, getAuthCookieOptions());
    if (permanentGrantToken) {
      res.cookie('cinecraft_permanent_grant', permanentGrantToken, getPermanentGrantCookieOptions());
    }

    const isPasswordSet = userPasswordStore.has(userEmail) || user.passwordSet === true;
    const needsPasswordParam = !isPasswordSet ? '&needs_password=true' : '';
    const grantParam = permanentGrantToken ? `&grant=${encodeURIComponent(permanentGrantToken)}` : '';

    // Redirect to Admin Dashboard
    return res.redirect(`${clientUrl}/admin/dashboard?token=${token}${needsPasswordParam}${grantParam}`);
  } catch (error) {
    return res.redirect(`${clientUrl}/admin/login?error=${encodeURIComponent(error.message)}`);
  }
};

export const getMe = async (req, res) => {
  try {
    const userEmail = (req.user.email || '').toLowerCase().trim();
    let hasPassword = userPasswordStore.has(userEmail);
    if (getIsMongoConnected()) {
      try {
        const dbUser = await User.findOne({ email: userEmail });
        if (dbUser?.passwordSet) hasPassword = true;
      } catch {}
    }

    const permanentGrantToken = signPermanentAdminGrant(userEmail);
    if (permanentGrantToken) {
      res.cookie('cinecraft_permanent_grant', permanentGrantToken, getPermanentGrantCookieOptions());
    }

    res.json({
      success: true,
      permanentGrantToken,
      user: {
        id: req.user._id || req.user.id,
        email: req.user.email,
        name: req.user.name,
        avatar: req.user.avatar,
        role: req.user.role,
        lastLogin: req.user.lastLogin,
        passwordSet: hasPassword,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const setPassword = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const userEmail = (req.user.email || '').toLowerCase().trim();
    userPasswordStore.set(userEmail, password);

    if (getIsMongoConnected()) {
      try {
        await User.findOneAndUpdate(
          { email: userEmail },
          { password, passwordSet: true },
          { upsert: true }
        );
      } catch (err) {
        console.warn('[setPassword DB update error]:', err.message);
      }
    }

    res.json({
      success: true,
      message: 'Admin account password has been set successfully.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const devAdminLogin = async (req, res) => {
  try {
    const { email, password, permanentGrantToken } = req.body;
    const targetEmail = (email || '').toLowerCase().trim();

    if (!targetEmail) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an authorized admin email.',
      });
    }

    const grantCandidates = [permanentGrantToken, req.cookies?.cinecraft_permanent_grant].filter(Boolean);

    // Check if email is permanently approved by existing admins, env whitelist, DB, Redis, or verified grant proof
    if (!(await isEmailApprovedAsync(targetEmail, grantCandidates))) {
      // Register durable pending admin access request for existing admin approval
      await createAccessRequest({
        email: targetEmail,
        name: targetEmail.split('@')[0],
        source: 'email_login',
      });

      return res.status(403).json({
        success: false,
        pendingApproval: true,
        message: `Access request submitted for ${targetEmail}. An existing admin must approve your request in the notification center before you can sign in.`,
      });
    }

    // Verify Password
    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required to access the admin portal.',
      });
    }

    let storedPassword = userPasswordStore.get(targetEmail) || DEFAULT_ADMIN_PASSWORD;
    let isPasswordSet = userPasswordStore.has(targetEmail);

    let user = null;
    if (getIsMongoConnected()) {
      try {
        user = await User.findOne({ email: targetEmail });
        if (user) {
          if (user.password) {
            storedPassword = user.password;
            isPasswordSet = user.passwordSet || true;
          }
        } else {
          user = await User.create({
            email: targetEmail,
            name: targetEmail.split('@')[0].toUpperCase(),
            role: 'admin',
            password: storedPassword,
            passwordSet: false,
            avatar: '',
            lastLogin: new Date(),
          });
        }
      } catch (dbErr) {
        console.warn('[Admin Login DB error]:', dbErr.message);
      }
    }

    // Validate password (personal password once set; initial default only before personal password is set)
    const passwordMatches = isPasswordSet
      ? password === storedPassword
      : password === storedPassword || password === DEFAULT_ADMIN_PASSWORD;

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password. Please enter your authorized admin password.',
      });
    }

    if (!user) {
      // In-memory fallback if MongoDB connection is pending or offline
      user = {
        _id: `user-${targetEmail}`,
        email: targetEmail,
        name: targetEmail.split('@')[0].toUpperCase(),
        role: 'admin',
        passwordSet: isPasswordSet,
        avatar: '',
      };
    }

    const token = signToken(user);
    const issuedGrant = signPermanentAdminGrant(targetEmail);

    res.cookie('cinecraft_token', token, getAuthCookieOptions());
    if (issuedGrant) {
      res.cookie('cinecraft_permanent_grant', issuedGrant, getPermanentGrantCookieOptions());
    }

    res.json({
      success: true,
      token,
      permanentGrantToken: issuedGrant,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        passwordSet: isPasswordSet,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const logout = (req, res) => {
  res.clearCookie('cinecraft_token', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
  });
  res.json({ success: true, message: 'Logged out successfully.' });
};

export const requestAccess = async (req, res) => {
  try {
    const { email, name, permanentGrantToken } = req.body;
    const cleanEmail = (email || '').toLowerCase().trim();

    if (!cleanEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required to submit an access request.',
      });
    }

    const grantCandidates = [permanentGrantToken, req.cookies?.cinecraft_permanent_grant].filter(Boolean);

    if (await isEmailApprovedAsync(cleanEmail, grantCandidates)) {
      let dbUser = null;
      if (getIsMongoConnected()) {
        try {
          dbUser = await User.findOne({ email: cleanEmail });
        } catch {}
      }

      const user = {
        id: dbUser?._id?.toString() || `user-${cleanEmail}`,
        email: cleanEmail,
        name: dbUser?.name || name || cleanEmail.split('@')[0].toUpperCase(),
        role: dbUser?.role || 'admin',
        avatar: dbUser?.avatar || '',
        passwordSet: Boolean(dbUser?.passwordSet || userPasswordStore.has(cleanEmail)),
      };
      const token = signToken(user);
      const issuedGrant = signPermanentAdminGrant(cleanEmail);
      res.cookie('cinecraft_token', token, getAuthCookieOptions());
      if (issuedGrant) {
        res.cookie('cinecraft_permanent_grant', issuedGrant, getPermanentGrantCookieOptions());
      }
      return res.json({
        success: true,
        status: 'approved',
        token,
        permanentGrantToken: issuedGrant,
        user,
        message: 'This email is already an authorized administrator.',
      });
    }

    const result = await createAccessRequest({
      email: cleanEmail,
      name: name || cleanEmail.split('@')[0],
      source: 'portal_request',
    });

    res.json({
      success: true,
      status: 'pending',
      pendingApproval: true,
      message: 'Access request submitted to existing admins. Please await live approval.',
      request: result.request,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const checkRequestStatus = async (req, res) => {
  try {
    const email = req.query.email;
    const cleanEmail = (email || '').toLowerCase().trim();

    if (!cleanEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email parameter is required.',
      });
    }

    const grantCandidates = [req.query.grant, req.cookies?.cinecraft_permanent_grant].filter(Boolean);
    const result = await getAccessRequestStatus(cleanEmail);

    let token = null;
    let issuedGrant = null;
    let user = null;

    if (result.status === 'approved' || (await isEmailApprovedAsync(cleanEmail, grantCandidates))) {
      let dbUser = null;
      if (getIsMongoConnected()) {
        try {
          dbUser = await User.findOne({ email: cleanEmail });
        } catch {}
      }

      user = {
        id: dbUser?._id?.toString() || `user-${cleanEmail}`,
        email: cleanEmail,
        name: dbUser?.name || result.request?.name || cleanEmail.split('@')[0].toUpperCase(),
        role: dbUser?.role || 'admin',
        avatar: dbUser?.avatar || result.request?.avatar || '',
        passwordSet: Boolean(dbUser?.passwordSet || userPasswordStore.has(cleanEmail)),
      };
      token = signToken(user);
      issuedGrant = signPermanentAdminGrant(cleanEmail);
      res.cookie('cinecraft_token', token, getAuthCookieOptions());
      if (issuedGrant) {
        res.cookie('cinecraft_permanent_grant', issuedGrant, getPermanentGrantCookieOptions());
      }
    }

    res.json({
      success: true,
      status: issuedGrant ? 'approved' : result.status,
      token,
      permanentGrantToken: issuedGrant,
      user,
      request: result.request || null,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
