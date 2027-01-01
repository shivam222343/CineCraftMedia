import { Router } from 'express';
import passport from 'passport';
import {
  googleCallback,
  getMe,
  devAdminLogin,
  logout,
  requestAccess,
  checkRequestStatus,
  setPassword,
  dismissPasswordPrompt,
  updateProfile,
  uploadProfileAvatar,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

const getDefaultClientUrl = () =>
  (
    process.env.CLIENT_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://cinecraftmedia.in'
      : 'http://localhost:5173')
  ).replace(/\/+$/, '');

const ALLOWED_OAUTH_CLIENT_ORIGINS = [
  process.env.CLIENT_URL,
  'https://cinecraftmedia.in',
  'https://www.cinecraftmedia.in',
  'https://cinecraftmedia.com',
  'https://www.cinecraftmedia.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
]
  .filter(Boolean)
  .map((url) => url.replace(/\/+$/, ''));

const resolveSafeClientUrl = (candidateOrigin) => {
  if (!candidateOrigin || typeof candidateOrigin !== 'string') {
    return getDefaultClientUrl();
  }
  const normalized = candidateOrigin.trim().replace(/\/+$/, '');
  return ALLOWED_OAUTH_CLIENT_ORIGINS.includes(normalized)
    ? normalized
    : getDefaultClientUrl();
};

// Google OAuth initiate (captures safe frontend origin & optional permanent admin grants in OAuth state)
router.get('/google', (req, res, next) => {
  const safeOrigin = resolveSafeClientUrl(req.query.origin);
  let grants = [];
  if (typeof req.query.grants === 'string' && req.query.grants.length > 0 && req.query.grants.length < 4000) {
    grants = req.query.grants.split(',').map((g) => g.trim()).filter(Boolean).slice(0, 6);
  } else if (typeof req.query.grant === 'string' && req.query.grant.length > 0 && req.query.grant.length < 1500) {
    grants = [req.query.grant.trim()];
  }
  const state = Buffer.from(JSON.stringify({ origin: safeOrigin, grants })).toString('base64url');

  passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
    state,
  })(req, res, next);
});

// Google OAuth callback with custom handler for pending approvals
router.get('/google/callback', (req, res, next) => {
  let stateOrigin = null;
  let stateGrants = [];
  if (typeof req.query.state === 'string' && req.query.state.length > 0) {
    try {
      const parsed = JSON.parse(Buffer.from(req.query.state, 'base64url').toString('utf8'));
      stateOrigin = parsed?.origin;
      if (Array.isArray(parsed?.grants)) {
        stateGrants = parsed.grants;
      }
    } catch {
      stateOrigin = null;
    }
  }
  const clientUrl = resolveSafeClientUrl(stateOrigin);
  req.oauthClientUrl = clientUrl;
  req.oauthGrants = stateGrants;

  passport.authenticate('google', { session: false }, (err, user, info) => {
    if (err) {
      return res.redirect(`${clientUrl}/admin/login?error=${encodeURIComponent(err.message)}`);
    }
    if (!user) {
      if (info?.message === 'pending_approval') {
        const emailParam = info?.email ? `&email=${encodeURIComponent(info.email)}` : '';
        const nameParam = info?.name ? `&name=${encodeURIComponent(info.name)}` : '';
        return res.redirect(`${clientUrl}/admin/login?status=pending_approval${emailParam}${nameParam}`);
      }
      return res.redirect(`${clientUrl}/admin/login?error=google_auth_failed`);
    }
    req.user = user;
    googleCallback(req, res);
  })(req, res, next);
});

// Get authenticated admin info
router.get('/me', requireAuth, getMe);

// Set / Update admin account password
router.post('/set-password', requireAuth, setPassword);

// Dismiss Set Password prompt permanently for this user
router.post('/dismiss-password-prompt', requireAuth, dismissPasswordPrompt);

// Manage user profile & upload profile avatar
router.patch('/profile', requireAuth, updateProfile);
router.post('/profile/avatar', requireAuth, upload.single('avatar'), uploadProfileAvatar);

// Submit new admin access request for live review
router.post('/request-access', requestAccess);

// Check access request status (polled by candidate status page)
router.get('/request-status', checkRequestStatus);

// Dev/Testing Admin Login (Bypass when Google OAuth Client ID isn't live)
router.post('/dev-login', devAdminLogin);

// Logout
router.post('/logout', logout);

export default router;
