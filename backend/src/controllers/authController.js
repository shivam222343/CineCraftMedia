import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { HrEmployee } from '../models/HrmsModels.js';
import { getIsMongoConnected } from '../config/db.js';
import {
  isEmailApprovedAsync,
  createAccessRequest,
  getAccessRequestStatus,
  signPermanentAdminGrant,
  getUserRoleAsync,
  getUserPasswordInfo,
  setUserPasswordForEmail,
  getUserProfileInfo,
  updateUserProfileForEmail,
  dismissPasswordPromptForEmail,
  normalizePortalRole,
} from '../services/notificationService.js';

const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@12345';

const signToken = (user) => {
  const jwtSecret = process.env.JWT_SECRET || 'super_secret_jwt_key_cinecraft_2026_change_in_production';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      name: user.name,
      role: normalizePortalRole(user.role),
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
    const prof = getUserProfileInfo(userEmail);
    const resolvedRole = normalizePortalRole(user.role || (await getUserRoleAsync(userEmail)));
    const authUser = {
      ...user,
      name: prof.name || user.name,
      avatar: prof.avatar || user.avatar || '',
      role: resolvedRole,
    };
    const token = signToken(authUser);
    const permanentGrantToken = signPermanentAdminGrant(userEmail, resolvedRole);

    // Set HTTP-Only Session + Permanent Grant Cookies
    res.cookie('cinecraft_token', token, getAuthCookieOptions());
    if (permanentGrantToken) {
      res.cookie('cinecraft_permanent_grant', permanentGrantToken, getPermanentGrantCookieOptions());
    }

    const passInfo = getUserPasswordInfo(userEmail);
    const isPasswordSet = passInfo.hasCustomPassword || user.passwordSet === true || prof.passwordSet;
    const dontShowPrompt = Boolean(passInfo.dontShowPasswordPrompt || user.dontShowPasswordPrompt || prof.dontShowPasswordPrompt);
    const needsPasswordParam = !isPasswordSet && !dontShowPrompt ? '&needs_password=true' : '';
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
    const passInfo = getUserPasswordInfo(userEmail);
    const prof = getUserProfileInfo(userEmail);
    let hasPassword = passInfo.hasCustomPassword || prof.passwordSet;
    let dontShowPasswordPrompt = passInfo.dontShowPasswordPrompt || prof.dontShowPasswordPrompt;
    let dbUser = null;

    if (getIsMongoConnected()) {
      try {
        dbUser = await User.findOne({ email: userEmail });
        if (dbUser?.passwordSet) hasPassword = true;
        if (dbUser?.dontShowPasswordPrompt) dontShowPasswordPrompt = true;
      } catch {}
    }

    const grantCandidates = [req.cookies?.cinecraft_permanent_grant].filter(Boolean);
    const resolvedRole = await getUserRoleAsync(userEmail, grantCandidates);
    const permanentGrantToken = signPermanentAdminGrant(userEmail, resolvedRole);
    if (permanentGrantToken) {
      res.cookie('cinecraft_permanent_grant', permanentGrantToken, getPermanentGrantCookieOptions());
    }

    res.json({
      success: true,
      permanentGrantToken,
      user: {
        id: req.user._id || req.user.id,
        email: req.user.email,
        name: prof.name || dbUser?.name || req.user.name,
        avatar: prof.avatar || dbUser?.avatar || req.user.avatar || '',
        phone: prof.phone || dbUser?.phone || '',
        designation: prof.designation || dbUser?.designation || '',
        role: resolvedRole,
        lastLogin: req.user.lastLogin,
        passwordSet: hasPassword,
        dontShowPasswordPrompt,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const setPassword = async (req, res) => {
  try {
    const { password, dontShowAgain } = req.body || {};
    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const userEmail = (req.user.email || '').toLowerCase().trim();
    const shouldDismiss = Boolean(dontShowAgain);
    setUserPasswordForEmail(userEmail, password, shouldDismiss);

    if (getIsMongoConnected()) {
      try {
        await User.findOneAndUpdate(
          { email: userEmail },
          {
            $set: {
              password,
              passwordSet: true,
              ...(shouldDismiss ? { dontShowPasswordPrompt: true } : {}),
            },
          },
          { upsert: true }
        );
      } catch (err) {
        console.warn('[setPassword DB update error]:', err.message);
      }
    }

    res.json({
      success: true,
      message: 'Account password saved! You can now sign in with email & password.',
      passwordSet: true,
      dontShowPasswordPrompt: shouldDismiss,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const dismissPasswordPrompt = async (req, res) => {
  try {
    const userEmail = (req.user.email || '').toLowerCase().trim();
    dismissPasswordPromptForEmail(userEmail);

    if (getIsMongoConnected()) {
      try {
        await User.findOneAndUpdate(
          { email: userEmail },
          { $set: { dontShowPasswordPrompt: true } }
        );
      } catch {}
    }

    res.json({
      success: true,
      message: 'Password prompt preference saved.',
      dontShowPasswordPrompt: true,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userEmail = (req.user.email || '').toLowerCase().trim();
    const { name, avatar, phone, designation } = req.body || {};

    const updatedProf = updateUserProfileForEmail(userEmail, {
      ...(typeof name === 'string' && name.trim() ? { name: name.trim() } : {}),
      ...(typeof avatar === 'string' ? { avatar } : {}),
      ...(typeof phone === 'string' ? { phone } : {}),
      ...(typeof designation === 'string' ? { designation } : {}),
    });

    let dbUser = null;
    if (getIsMongoConnected()) {
      try {
        const updateDoc = {
          ...(typeof name === 'string' && name.trim() ? { name: name.trim() } : {}),
          ...(typeof avatar === 'string' ? { avatar } : {}),
          ...(typeof phone === 'string' ? { phone } : {}),
          ...(typeof designation === 'string' ? { designation } : {}),
        };
        dbUser = await User.findOneAndUpdate(
          { email: userEmail },
          { $set: updateDoc },
          { new: true }
        );
        const empUpdates = {
          ...(typeof avatar === 'string' ? { avatarUrl: avatar } : {}),
          ...(typeof phone === 'string' && phone ? { phone } : {}),
          ...(typeof name === 'string' && name.trim() ? { fullName: name.trim() } : {}),
        };
        if (Object.keys(empUpdates).length > 0) {
          await HrEmployee.updateOne({ email: userEmail }, { $set: empUpdates }).catch(() => {});
        }
      } catch {}
    }

    const resolvedRole = await getUserRoleAsync(userEmail, [req.cookies?.cinecraft_permanent_grant].filter(Boolean));
    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: dbUser?._id?.toString() || req.user.id || `user-${userEmail}`,
        email: userEmail,
        name: updatedProf?.name || dbUser?.name || req.user.name,
        avatar: typeof updatedProf?.avatar === 'string' ? updatedProf.avatar : (dbUser?.avatar || req.user.avatar || ''),
        phone: updatedProf?.phone || dbUser?.phone || '',
        designation: updatedProf?.designation || dbUser?.designation || '',
        role: resolvedRole,
        passwordSet: Boolean(updatedProf?.passwordSet || dbUser?.passwordSet),
        dontShowPasswordPrompt: Boolean(updatedProf?.dontShowPasswordPrompt || dbUser?.dontShowPasswordPrompt),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const uploadProfileAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded.' });
    }
    const userEmail = (req.user.email || '').toLowerCase().trim();
    const avatarUrl = `/uploads/${req.file.filename}`;

    updateUserProfileForEmail(userEmail, { avatar: avatarUrl });

    if (getIsMongoConnected()) {
      try {
        await User.findOneAndUpdate({ email: userEmail }, { $set: { avatar: avatarUrl } });
        await HrEmployee.updateOne({ email: userEmail }, { $set: { avatarUrl } }).catch(() => {});
      } catch {}
    }

    return res.json({
      success: true,
      avatar: avatarUrl,
      message: 'Profile photo updated.',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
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

    const passInfo = getUserPasswordInfo(targetEmail);
    const prof = getUserProfileInfo(targetEmail);
    let storedPassword = passInfo.password;
    let isPasswordSet = passInfo.hasCustomPassword || prof.passwordSet;
    let dontShowPasswordPrompt = passInfo.dontShowPasswordPrompt || prof.dontShowPasswordPrompt;
    const resolvedRole = await getUserRoleAsync(targetEmail, grantCandidates);

    let user = null;
    if (getIsMongoConnected()) {
      try {
        user = await User.findOne({ email: targetEmail });
        if (user) {
          if (user.isActive === false) {
            return res.status(403).json({
              success: false,
              message: 'Your portal account has been deactivated by an administrator.',
            });
          }
          if (user.password && (user.passwordSet || !passInfo.hasCustomPassword)) {
            storedPassword = user.password;
            isPasswordSet = Boolean(user.passwordSet || passInfo.hasCustomPassword);
          }
          if (user.dontShowPasswordPrompt) {
            dontShowPasswordPrompt = true;
          }
          if (normalizePortalRole(user.role) !== resolvedRole) {
            user.role = resolvedRole;
            await user.save().catch(() => {});
          }
        } else {
          user = await User.create({
            email: targetEmail,
            name: prof.name || targetEmail.split('@')[0].toUpperCase(),
            role: resolvedRole,
            password: storedPassword,
            passwordSet: isPasswordSet,
            dontShowPasswordPrompt,
            avatar: prof.avatar || '',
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
        message: 'Invalid password. Please enter your authorized portal password.',
      });
    }

    if (!user) {
      // In-memory fallback if MongoDB connection is pending or offline
      user = {
        _id: `user-${targetEmail}`,
        email: targetEmail,
        name: prof.name || targetEmail.split('@')[0].toUpperCase(),
        role: resolvedRole,
        passwordSet: isPasswordSet,
        dontShowPasswordPrompt,
        avatar: prof.avatar || '',
      };
    }

    const token = signToken({ ...user, name: prof.name || user.name, role: resolvedRole });
    const issuedGrant = signPermanentAdminGrant(targetEmail, resolvedRole);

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
        name: prof.name || user.name,
        role: resolvedRole,
        avatar: prof.avatar || user.avatar || '',
        phone: prof.phone || user.phone || '',
        designation: prof.designation || user.designation || '',
        passwordSet: isPasswordSet,
        dontShowPasswordPrompt,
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

      const resolvedRole = await getUserRoleAsync(cleanEmail, grantCandidates);
      const passInfo = getUserPasswordInfo(cleanEmail);
      const prof = getUserProfileInfo(cleanEmail);
      const user = {
        id: dbUser?._id?.toString() || `user-${cleanEmail}`,
        email: cleanEmail,
        name: prof.name || dbUser?.name || name || cleanEmail.split('@')[0].toUpperCase(),
        role: resolvedRole,
        avatar: prof.avatar || dbUser?.avatar || '',
        phone: prof.phone || dbUser?.phone || '',
        designation: prof.designation || dbUser?.designation || '',
        passwordSet: Boolean(dbUser?.passwordSet || passInfo.hasCustomPassword || prof.passwordSet),
        dontShowPasswordPrompt: Boolean(dbUser?.dontShowPasswordPrompt || passInfo.dontShowPasswordPrompt),
      };
      const token = signToken(user);
      const issuedGrant = signPermanentAdminGrant(cleanEmail, resolvedRole);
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
        message: 'This email is already an authorized portal user.',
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

      const resolvedRole = await getUserRoleAsync(cleanEmail, grantCandidates);
      const passInfo = getUserPasswordInfo(cleanEmail);
      const prof = getUserProfileInfo(cleanEmail);
      user = {
        id: dbUser?._id?.toString() || `user-${cleanEmail}`,
        email: cleanEmail,
        name: prof.name || dbUser?.name || result.request?.name || cleanEmail.split('@')[0].toUpperCase(),
        role: resolvedRole,
        avatar: prof.avatar || dbUser?.avatar || result.request?.avatar || '',
        phone: prof.phone || dbUser?.phone || '',
        designation: prof.designation || dbUser?.designation || '',
        passwordSet: Boolean(dbUser?.passwordSet || passInfo.hasCustomPassword || prof.passwordSet),
        dontShowPasswordPrompt: Boolean(dbUser?.dontShowPasswordPrompt || passInfo.dontShowPasswordPrompt),
      };
      token = signToken(user);
      issuedGrant = signPermanentAdminGrant(cleanEmail, resolvedRole);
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
