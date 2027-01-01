import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { User } from '../models/User.js';
import { getIsMongoConnected } from './db.js';
import { isEmailApprovedAsync, getUserRoleAsync, createAccessRequest } from '../services/notificationService.js';

const extractOAuthGrantsFromReq = (req) => {
  const grants = [];
  if (req?.cookies?.cinecraft_permanent_grant) {
    grants.push(req.cookies.cinecraft_permanent_grant);
  }
  if (Array.isArray(req?.oauthGrants)) {
    grants.push(...req.oauthGrants);
  } else if (typeof req?.oauthGrant === 'string' && req.oauthGrant) {
    grants.push(req.oauthGrant);
  }
  return grants;
};

export const configurePassport = () => {
  const clientID = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const callbackURL =
    process.env.GOOGLE_CALLBACK_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://cinecraftmedia.onrender.com/api/auth/google/callback'
      : 'http://localhost:5000/api/auth/google/callback');

  if (!clientID || !clientSecret || clientID.includes('your_google_client_id')) {
    console.warn('[Auth Warning] Google OAuth Client ID or Secret not configured in .env. Admin bypass/dev auth available.');
    return;
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID,
        clientSecret,
        callbackURL,
        proxy: true,
        passReqToCallback: true,
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase();
          if (!email) {
            return done(null, false, { message: 'No email found in Google profile.' });
          }

          const grantCandidates = extractOAuthGrantsFromReq(req);
          // Check durable approval across DB Users, AccessRequests, Redis, disk fallback, whitelist, and permanent grant proofs
          const approved = await isEmailApprovedAsync(email, grantCandidates);
          if (!approved) {
            // Register persistent access request for existing admins to review & approve
            await createAccessRequest({
              email,
              name: profile.displayName || email.split('@')[0],
              avatar: profile.photos?.[0]?.value || '',
              source: 'google_oauth',
            });

            return done(null, false, {
              message: 'pending_approval',
              email,
              name: profile.displayName || email.split('@')[0],
            });
          }

          const resolvedRole = await getUserRoleAsync(email, grantCandidates);
          let user = null;

          // Attempt DB operation only if MongoDB is connected and ready
          if (getIsMongoConnected()) {
            try {
              user = await User.findOne({ googleId: profile.id });
              if (!user) {
                user = await User.findOne({ email });
              }

              if (user) {
                user.googleId = profile.id;
                user.name = user.name || profile.displayName;
                if (!user.avatar && profile.photos?.[0]?.value) {
                  user.avatar = profile.photos[0].value;
                }
                user.lastLogin = new Date();
                user.role = user.role === 'superadmin' ? 'superadmin' : resolvedRole;
                user.isActive = true;
                await user.save();
              } else {
                user = await User.create({
                  googleId: profile.id,
                  email,
                  name: profile.displayName || 'Portal User',
                  avatar: profile.photos?.[0]?.value || '',
                  role: resolvedRole,
                  isActive: true,
                  lastLogin: new Date(),
                });
              }
            } catch (dbErr) {
              console.warn('[Passport] DB write error, using fallback:', dbErr.message);
            }
          }

          // In-memory fallback if MongoDB is offline or query failed
          if (!user) {
            user = {
              _id: `google-${profile.id}`,
              id: `google-${profile.id}`,
              googleId: profile.id,
              email,
              name: profile.displayName || email.split('@')[0],
              avatar: profile.photos?.[0]?.value || '',
              role: resolvedRole,
              lastLogin: new Date(),
            };
          }

          return done(null, user);
        } catch (err) {
          console.error('[Passport Strategy Error]:', err.message);
          return done(err, null);
        }
      }
    )
  );

  passport.serializeUser((user, done) => {
    done(null, user.id || user._id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      if (getIsMongoConnected()) {
        const user = await User.findById(id);
        if (user) return done(null, user);
      }
      return done(null, { id, _id: id, name: 'Admin', role: 'admin' });
    } catch {
      done(null, { id, _id: id, name: 'Admin', role: 'admin' });
    }
  });
};
