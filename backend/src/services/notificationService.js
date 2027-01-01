import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AccessRequest } from '../models/AccessRequest.js';
import { HrEmployee } from '../models/HrmsModels.js';
import { INITIAL_HR_DATA } from './hrmsSeed.js';
import { getIsMongoConnected } from '../config/db.js';
import { getRedisClient, getIsRedisConnected } from '../config/redis.js';
import { notifyNewAccessRequest, notifyRequestStatusChanged } from './socketService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_DIR = path.resolve(__dirname, '../../data');
const STORE_FILE = path.join(STORE_DIR, 'admin-access-store.json');

const REDIS_KEYS = {
  APPROVED: 'ccm:auth:approved_admins:v1',
  REJECTED: 'ccm:auth:rejected_admins:v1',
  DELETED: 'ccm:auth:deleted_users:v1',
  REQUESTS: 'ccm:auth:access_requests:v1',
  ROLES: 'ccm:auth:user_roles:v1',
  PROFILES: 'ccm:auth:user_profiles:v1',
};

const CORE_OWNER_EMAILS = [
  'shivamdombe1@gmail.com',
  'shivamdombe23@gmail.com',
  'admin@cinecraftmedia.com',
  'director@cinecraftmedia.com',
  'shiva@cinecraftmedia.com',
];

const envAllowed = (process.env.ALLOWED_ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@12345';

const approvedEmailsSet = new Set([...CORE_OWNER_EMAILS, ...envAllowed]);
const rejectedEmailsSet = new Set();
const deletedEmailsSet = new Set();
const userRolesMap = new Map();
const userProfilesMap = new Map();
const userPasswordStore = new Map();

for (const ownerEmail of CORE_OWNER_EMAILS) {
  userRolesMap.set(ownerEmail, 'admin');
}
for (const envEmail of envAllowed) {
  userRolesMap.set(envEmail, 'admin');
}

export const normalizePortalRole = (role) => {
  if (role === 'admin' || role === 'superadmin') return 'admin';
  return 'member';
};

export const isEmailDeleted = (email) => {
  const clean = String(email || '').toLowerCase().trim();
  return Boolean(clean && deletedEmailsSet.has(clean));
};

export const setUserPasswordForEmail = (email, password, dontShowAgain = false) => {
  const clean = String(email || '').toLowerCase().trim();
  if (!clean || !password) return;
  userPasswordStore.set(clean, password);
  const prev = userProfilesMap.get(clean) || {};
  userProfilesMap.set(clean, {
    ...prev,
    email: clean,
    password,
    passwordSet: true,
    ...(dontShowAgain ? { dontShowPasswordPrompt: true } : {}),
  });
  saveDiskStore();
};

export const getUserPasswordInfo = (email) => {
  const clean = String(email || '').toLowerCase().trim();
  const prof = userProfilesMap.get(clean);
  const stored = userPasswordStore.get(clean) || prof?.password || DEFAULT_ADMIN_PASSWORD;
  const hasCustom = Boolean(userPasswordStore.has(clean) || prof?.passwordSet || prof?.password);
  return {
    hasCustomPassword: hasCustom,
    password: stored,
    dontShowPasswordPrompt: Boolean(prof?.dontShowPasswordPrompt),
  };
};

export const getUserProfileInfo = (email) => {
  const clean = String(email || '').toLowerCase().trim();
  const prof = userProfilesMap.get(clean) || {};
  return {
    name: prof.name || '',
    avatar: prof.avatar || '',
    phone: prof.phone || '',
    designation: prof.designation || '',
    passwordSet: Boolean(prof.passwordSet || userPasswordStore.has(clean) || prof.password),
    dontShowPasswordPrompt: Boolean(prof.dontShowPasswordPrompt),
  };
};

export const updateUserProfileForEmail = (email, updates = {}) => {
  const clean = String(email || '').toLowerCase().trim();
  if (!clean) return null;
  const prev = userProfilesMap.get(clean) || { email: clean };
  const merged = {
    ...prev,
    email: clean,
    ...(typeof updates.name === 'string' && updates.name.trim() ? { name: updates.name.trim() } : {}),
    ...(typeof updates.avatar === 'string' ? { avatar: updates.avatar } : {}),
    ...(typeof updates.phone === 'string' ? { phone: updates.phone } : {}),
    ...(typeof updates.designation === 'string' ? { designation: updates.designation } : {}),
    ...(typeof updates.dontShowPasswordPrompt === 'boolean'
      ? { dontShowPasswordPrompt: updates.dontShowPasswordPrompt }
      : {}),
    ...(typeof updates.passwordSet === 'boolean' ? { passwordSet: updates.passwordSet } : {}),
  };
  userProfilesMap.set(clean, merged);
  saveDiskStore();
  return merged;
};

export const dismissPasswordPromptForEmail = (email) => {
  return updateUserProfileForEmail(email, { dontShowPasswordPrompt: true });
};

const getJwtSecret = () =>
  process.env.JWT_SECRET || 'super_secret_jwt_key_cinecraft_2026_change_in_production';

export const signPermanentAdminGrant = (email, role = 'admin') => {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail) return null;
  const resolvedRole = normalizePortalRole(role);
  return jwt.sign(
    {
      email: cleanEmail,
      role: resolvedRole,
      permanent: true,
      type: 'permanent_admin_grant',
    },
    getJwtSecret(),
    { expiresIn: '3650d' }
  );
};

export const extractPermanentGrantRole = (tokenOrList, expectedEmail) => {
  const cleanExpected = String(expectedEmail || '').toLowerCase().trim();
  if (!cleanExpected || !tokenOrList) return null;

  const candidates = Array.isArray(tokenOrList) ? tokenOrList : [tokenOrList];
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    try {
      const decoded = jwt.verify(raw.trim(), getJwtSecret());
      if (
        decoded &&
        decoded.type === 'permanent_admin_grant' &&
        decoded.permanent === true &&
        String(decoded.email || '').toLowerCase().trim() === cleanExpected
      ) {
        return normalizePortalRole(decoded.role || 'admin');
      }
    } catch {
      // Ignore invalid/expired token candidate
    }
  }
  return null;
};

export const verifyPermanentAdminGrant = (tokenOrList, expectedEmail) => {
  return Boolean(extractPermanentGrantRole(tokenOrList, expectedEmail));
};

const SYSTEM_BOOT_NOTIFICATION = {
  id: 'system-init-1',
  type: 'system',
  title: 'CineCraft Engine Online',
  message: 'High-performance API server and persistent admin store are operational.',
  email: 'system',
  name: 'System',
  avatar: '',
  status: 'info',
  createdAt: new Date(Date.now() - 3600000).toISOString(),
  read: true,
};

let notificationsStore = [SYSTEM_BOOT_NOTIFICATION];

const loadDiskStore = () => {
  try {
    if (!fs.existsSync(STORE_FILE)) return;
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed?.approvedEmails)) {
      for (const email of parsed.approvedEmails) {
        const clean = String(email || '').toLowerCase().trim();
        if (clean) approvedEmailsSet.add(clean);
      }
    }

    if (parsed?.userRoles && typeof parsed.userRoles === 'object') {
      for (const [em, r] of Object.entries(parsed.userRoles)) {
        const clean = String(em || '').toLowerCase().trim();
        if (clean) userRolesMap.set(clean, normalizePortalRole(r));
      }
    }

    if (Array.isArray(parsed?.userProfiles)) {
      for (const prof of parsed.userProfiles) {
        if (prof?.email) {
          const clean = String(prof.email).toLowerCase().trim();
          userProfilesMap.set(clean, { ...prof, email: clean });
          if (prof.role) userRolesMap.set(clean, normalizePortalRole(prof.role));
          if (prof.password) userPasswordStore.set(clean, prof.password);
        }
      }
    }

    if (Array.isArray(parsed?.rejectedEmails)) {
      for (const email of parsed.rejectedEmails) {
        const clean = String(email || '').toLowerCase().trim();
        if (clean && !approvedEmailsSet.has(clean)) rejectedEmailsSet.add(clean);
      }
    }

    if (Array.isArray(parsed?.deletedEmails)) {
      for (const email of parsed.deletedEmails) {
        const clean = String(email || '').toLowerCase().trim();
        if (clean && !CORE_OWNER_EMAILS.includes(clean)) {
          deletedEmailsSet.add(clean);
          approvedEmailsSet.delete(clean);
          userRolesMap.delete(clean);
          userProfilesMap.delete(clean);
        }
      }
    }

    if (Array.isArray(parsed?.requests)) {
      const normalized = parsed.requests.filter((n) => n && n.type === 'access_request' && n.email);
      for (const reqItem of normalized) {
        const clean = String(reqItem.email).toLowerCase().trim();
        if (reqItem.status === 'approved') {
          approvedEmailsSet.add(clean);
          rejectedEmailsSet.delete(clean);
          if (reqItem.assignedRole && !userRolesMap.has(clean)) {
            userRolesMap.set(clean, normalizePortalRole(reqItem.assignedRole));
          }
        } else if (reqItem.status === 'rejected' && !CORE_OWNER_EMAILS.includes(clean)) {
          rejectedEmailsSet.add(clean);
        }
      }
      notificationsStore = [...normalized, SYSTEM_BOOT_NOTIFICATION];
    }
  } catch (err) {
    console.warn('[Notification Store] Could not load disk fallback:', err.message);
  }
};

const persistToRedis = async () => {
  if (!getIsRedisConnected()) return;
  const client = getRedisClient();
  if (!client) return;
  try {
    const accessRequestsOnly = notificationsStore.filter((n) => n.type === 'access_request');
    const rolesObj = Object.fromEntries(userRolesMap.entries());
    const profilesArr = Array.from(userProfilesMap.values());
    await Promise.all([
      client.set(REDIS_KEYS.APPROVED, JSON.stringify(Array.from(approvedEmailsSet))),
      client.set(REDIS_KEYS.REJECTED, JSON.stringify(Array.from(rejectedEmailsSet))),
      client.set(REDIS_KEYS.DELETED, JSON.stringify(Array.from(deletedEmailsSet))),
      client.set(REDIS_KEYS.REQUESTS, JSON.stringify(accessRequestsOnly)),
      client.set(REDIS_KEYS.ROLES, JSON.stringify(rolesObj)),
      client.set(REDIS_KEYS.PROFILES, JSON.stringify(profilesArr)),
    ]);
  } catch (err) {
    console.warn('[Notification Store] Redis persist warning:', err.message);
  }
};

const loadFromRedis = async () => {
  if (!getIsRedisConnected()) return;
  const client = getRedisClient();
  if (!client) return;
  try {
    const [rawApproved, rawRejected, rawDeleted, rawReqs, rawRoles, rawProfiles] = await Promise.all([
      client.get(REDIS_KEYS.APPROVED),
      client.get(REDIS_KEYS.REJECTED),
      client.get(REDIS_KEYS.DELETED),
      client.get(REDIS_KEYS.REQUESTS),
      client.get(REDIS_KEYS.ROLES),
      client.get(REDIS_KEYS.PROFILES),
    ]);

    if (rawDeleted) {
      const arrDel = JSON.parse(rawDeleted);
      if (Array.isArray(arrDel)) {
        for (const em of arrDel) {
          const clean = String(em || '').toLowerCase().trim();
          if (clean && !CORE_OWNER_EMAILS.includes(clean)) {
            deletedEmailsSet.add(clean);
            approvedEmailsSet.delete(clean);
          }
        }
      }
    }

    if (rawApproved) {
      const arr = JSON.parse(rawApproved);
      if (Array.isArray(arr)) {
        for (const em of arr) {
          const clean = String(em || '').toLowerCase().trim();
          if (clean) approvedEmailsSet.add(clean);
        }
      }
    }

    if (rawRoles) {
      const parsedRoles = JSON.parse(rawRoles);
      if (parsedRoles && typeof parsedRoles === 'object') {
        for (const [em, r] of Object.entries(parsedRoles)) {
          const clean = String(em || '').toLowerCase().trim();
          if (clean) userRolesMap.set(clean, normalizePortalRole(r));
        }
      }
    }

    if (rawProfiles) {
      const arrProf = JSON.parse(rawProfiles);
      if (Array.isArray(arrProf)) {
        for (const prof of arrProf) {
          if (prof?.email) {
            const clean = String(prof.email).toLowerCase().trim();
            userProfilesMap.set(clean, { ...prof, email: clean });
            if (prof.password) userPasswordStore.set(clean, prof.password);
          }
        }
      }
    }

    if (rawRejected) {
      const arr = JSON.parse(rawRejected);
      if (Array.isArray(arr)) {
        for (const em of arr) {
          const clean = String(em || '').toLowerCase().trim();
          if (clean && !approvedEmailsSet.has(clean)) rejectedEmailsSet.add(clean);
        }
      }
    }

    if (rawReqs) {
      const arr = JSON.parse(rawReqs);
      if (Array.isArray(arr)) {
        const byEmail = new Map();
        for (const n of notificationsStore) {
          if (n.type === 'access_request' && n.email) byEmail.set(n.email, n);
        }
        for (const r of arr) {
          if (r && r.type === 'access_request' && r.email) {
            const clean = r.email.toLowerCase().trim();
            if (!byEmail.has(clean) || r.status === 'approved') {
              byEmail.set(clean, { ...r, email: clean });
            }
            if (r.status === 'approved') {
              approvedEmailsSet.add(clean);
              rejectedEmailsSet.delete(clean);
            }
          }
        }
        const sorted = Array.from(byEmail.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        notificationsStore = [...sorted, SYSTEM_BOOT_NOTIFICATION];
      }
    }
  } catch (err) {
    console.warn('[Notification Store] Redis load warning:', err.message);
  }
};

const saveDiskStore = () => {
  try {
    if (!fs.existsSync(STORE_DIR)) {
      fs.mkdirSync(STORE_DIR, { recursive: true });
    }
    const accessRequestsOnly = notificationsStore.filter((n) => n.type === 'access_request');
    const payload = {
      approvedEmails: Array.from(approvedEmailsSet),
      rejectedEmails: Array.from(rejectedEmailsSet),
      deletedEmails: Array.from(deletedEmailsSet),
      userRoles: Object.fromEntries(userRolesMap.entries()),
      userProfiles: Array.from(userProfilesMap.values()).map((p) => ({
        ...p,
        password: userPasswordStore.get(p.email) || p.password || '',
      })),
      requests: accessRequestsOnly,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(payload, null, 2), 'utf8');
  } catch (err) {
    console.warn('[Notification Store] Could not save disk fallback:', err.message);
  }
  persistToRedis().catch(() => {});
};

// Initialize from disk fallback immediately on startup
loadDiskStore();

const toNotificationItem = (doc) => ({
  id: doc.requestId || doc._id?.toString(),
  type: 'access_request',
  title: 'New Admin Access Request',
  message: `${doc.name || doc.email} is requesting admin dashboard access.`,
  email: doc.email,
  name: doc.name || doc.email.split('@')[0],
  avatar: doc.avatar || '',
  source: doc.source || 'portal_request',
  status: doc.status || 'pending',
  createdAt: (doc.createdAt ? new Date(doc.createdAt) : new Date()).toISOString(),
  read: Boolean(doc.read),
  approvedAt: doc.approvedAt ? new Date(doc.approvedAt).toISOString() : undefined,
  rejectedAt: doc.rejectedAt ? new Date(doc.rejectedAt).toISOString() : undefined,
});

const upsertMemoryNotification = (item) => {
  const cleanEmail = (item.email || '').toLowerCase().trim();
  const idx = notificationsStore.findIndex(
    (n) => n.type === 'access_request' && (n.id === item.id || n.email === cleanEmail)
  );
  if (idx !== -1) {
    notificationsStore[idx] = { ...notificationsStore[idx], ...item, email: cleanEmail };
  } else {
    notificationsStore.unshift({ ...item, email: cleanEmail });
  }
  saveDiskStore();
};

export const syncApprovedAdminsFromDb = async () => {
  await loadFromRedis();
  if (!getIsMongoConnected()) return;
  try {
    const [dbUsers, dbRequests, dbEmployees] = await Promise.all([
      User.find({ isActive: { $ne: false } }).select('email name role avatar passwordSet lastLogin').lean(),
      AccessRequest.find().sort({ createdAt: -1 }).lean(),
      HrEmployee.find().select('email fullName designation phone status avatarUrl').lean().catch(() => []),
    ]);

    const deactivatedUsers = await User.find({ isActive: false }).select('email').lean().catch(() => []);
    const deactivatedSet = new Set(
      deactivatedUsers.map((u) => String(u?.email || '').toLowerCase().trim()).filter(Boolean)
    );

    for (const usr of dbUsers) {
      if (usr?.email) {
        const clean = usr.email.toLowerCase().trim();
        approvedEmailsSet.add(clean);
        rejectedEmailsSet.delete(clean);
        userRolesMap.set(clean, normalizePortalRole(usr.role));
        const existing = userProfilesMap.get(clean) || {};
        userProfilesMap.set(clean, {
          ...existing,
          email: clean,
          name: usr.name || existing.name || clean.split('@')[0].toUpperCase(),
          role: normalizePortalRole(usr.role),
          isActive: true,
          avatar: usr.avatar || existing.avatar || '',
          passwordSet: Boolean(usr.passwordSet || existing.passwordSet),
          lastLogin: usr.lastLogin,
        });
      }
    }

    const employeeList =
      Array.isArray(dbEmployees) && dbEmployees.length > 0 ? dbEmployees : INITIAL_HR_DATA.employees || [];
    for (const emp of employeeList) {
      const clean = String(emp?.email || '').toLowerCase().trim();
      if (!clean || emp.status === 'Separated') continue;
      if (rejectedEmailsSet.has(clean) || deletedEmailsSet.has(clean) || deactivatedSet.has(clean)) continue;
      approvedEmailsSet.add(clean);
      if (!userRolesMap.has(clean)) {
        userRolesMap.set(clean, CORE_OWNER_EMAILS.includes(clean) || envAllowed.includes(clean) ? 'admin' : 'member');
      }
      const existing = userProfilesMap.get(clean) || {};
      userProfilesMap.set(clean, {
        ...existing,
        email: clean,
        name: existing.name || emp.fullName || clean.split('@')[0].toUpperCase(),
        avatar: existing.avatar || emp.avatarUrl || '',
        phone: existing.phone || emp.phone || '',
        designation: existing.designation || emp.designation || '',
        role: userRolesMap.get(clean),
        isActive: existing.isActive !== false,
      });
    }

    const memoryRequests = notificationsStore.filter((n) => n.type === 'access_request');
    const mergedByEmail = new Map();

    // Load DB records first
    for (const reqDoc of dbRequests) {
      const item = toNotificationItem(reqDoc);
      mergedByEmail.set(item.email, item);
      if (item.status === 'approved') {
        approvedEmailsSet.add(item.email);
        rejectedEmailsSet.delete(item.email);
      } else if (item.status === 'rejected' && !approvedEmailsSet.has(item.email)) {
        rejectedEmailsSet.add(item.email);
      }
    }

    // Backfill any pending local/disk request created while DB was temporarily offline
    for (const mem of memoryRequests) {
      const clean = (mem.email || '').toLowerCase().trim();
      if (!clean) continue;
      if (!mergedByEmail.has(clean)) {
        mergedByEmail.set(clean, mem);
        AccessRequest.findOneAndUpdate(
          { email: clean },
          {
            $setOnInsert: {
              requestId: mem.id || `req-${Date.now()}`,
              email: clean,
              name: mem.name || clean.split('@')[0],
              avatar: mem.avatar || '',
              source: mem.source || 'portal_request',
              status: mem.status || 'pending',
              read: Boolean(mem.read),
            },
          },
          { upsert: true }
        ).catch(() => {});
      }
    }

    const sortedRequests = Array.from(mergedByEmail.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    notificationsStore = [...sortedRequests, SYSTEM_BOOT_NOTIFICATION];
    saveDiskStore();
  } catch (err) {
    console.warn('[Notification Sync Warning]:', err.message);
  }
};

export const isEmailApproved = (email) => {
  if (!email) return false;
  return approvedEmailsSet.has(email.toLowerCase().trim());
};

export const getUserRoleAsync = async (email, permanentGrantTokens = []) => {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail) return 'member';

  if (getIsMongoConnected()) {
    try {
      const dbUser = await User.findOne({ email: cleanEmail }).select('role isActive').lean();
      if (dbUser && dbUser.isActive !== false && dbUser.role) {
        const norm = normalizePortalRole(dbUser.role);
        userRolesMap.set(cleanEmail, norm);
        return norm;
      }
    } catch {}
  }

  if (userRolesMap.has(cleanEmail)) {
    return normalizePortalRole(userRolesMap.get(cleanEmail));
  }

  const grantRole = extractPermanentGrantRole(permanentGrantTokens, cleanEmail);
  if (grantRole) {
    userRolesMap.set(cleanEmail, grantRole);
    return grantRole;
  }

  if (CORE_OWNER_EMAILS.includes(cleanEmail) || envAllowed.includes(cleanEmail)) {
    return 'admin';
  }
  return 'member';
};

export const isEmailApprovedAsync = async (email, permanentGrantTokens = []) => {
  if (!email) return false;
  const cleanEmail = email.toLowerCase().trim();

  if (deletedEmailsSet.has(cleanEmail)) return false;
  if (approvedEmailsSet.has(cleanEmail)) return true;

  await loadFromRedis();
  if (deletedEmailsSet.has(cleanEmail)) return false;
  if (approvedEmailsSet.has(cleanEmail)) return true;

  let explicitlyRevoked = rejectedEmailsSet.has(cleanEmail) || deletedEmailsSet.has(cleanEmail);

  if (getIsMongoConnected()) {
    try {
      const dbUser = await User.findOne({ email: cleanEmail }).lean();
      if (dbUser) {
        if (dbUser.isActive === false) {
          explicitlyRevoked = true;
          rejectedEmailsSet.add(cleanEmail);
        } else if (['admin', 'superadmin', 'member', 'editor'].includes(dbUser.role)) {
          const normRole = normalizePortalRole(dbUser.role);
          approvedEmailsSet.add(cleanEmail);
          userRolesMap.set(cleanEmail, normRole);
          rejectedEmailsSet.delete(cleanEmail);
          saveDiskStore();
          return true;
        }
      }

      const dbReq = await AccessRequest.findOne({ email: cleanEmail }).lean();
      if (dbReq?.status === 'approved') {
        const assignedRole = normalizePortalRole(dbReq.assignedRole || 'member');
        approvedEmailsSet.add(cleanEmail);
        userRolesMap.set(cleanEmail, assignedRole);
        rejectedEmailsSet.delete(cleanEmail);
        await User.findOneAndUpdate(
          { email: cleanEmail },
          {
            $set: {
              email: cleanEmail,
              name: dbReq.name || cleanEmail.split('@')[0].toUpperCase(),
              avatar: dbReq.avatar || '',
              role: assignedRole,
              isActive: true,
            },
          },
          { upsert: true }
        );
        saveDiskStore();
        return true;
      } else if (dbReq?.status === 'rejected') {
        explicitlyRevoked = true;
        rejectedEmailsSet.add(cleanEmail);
      }
    } catch (err) {
      console.warn('[isEmailApprovedAsync DB Error]:', err.message);
    }
  }

  // Fallback for stateless server restarts (e.g. Render sleep): verify signed permanent grant
  const grantRole = !explicitlyRevoked ? extractPermanentGrantRole(permanentGrantTokens, cleanEmail) : null;
  if (grantRole) {
    approvedEmailsSet.add(cleanEmail);
    if (!userRolesMap.has(cleanEmail)) userRolesMap.set(cleanEmail, grantRole);
    rejectedEmailsSet.delete(cleanEmail);
    if (getIsMongoConnected()) {
      User.findOneAndUpdate(
        { email: cleanEmail },
        {
          $set: {
            email: cleanEmail,
            name: cleanEmail.split('@')[0].toUpperCase(),
            role: userRolesMap.get(cleanEmail) || grantRole,
            isActive: true,
          },
        },
        { upsert: true }
      ).catch(() => {});
      AccessRequest.findOneAndUpdate(
        { email: cleanEmail },
        {
          $set: {
            requestId: `req-restored-${Date.now()}`,
            email: cleanEmail,
            status: 'approved',
            assignedRole: userRolesMap.get(cleanEmail) || grantRole,
            read: true,
            approvedAt: new Date(),
          },
        },
        { upsert: true }
      ).catch(() => {});
    }
    saveDiskStore();
    return true;
  }

  // Auto-grant direct portal access (Member/Employee) if email is an active registered Employee
  if (!explicitlyRevoked) {
    let matchedEmp = null;
    if (getIsMongoConnected()) {
      try {
        matchedEmp = await HrEmployee.findOne({ email: cleanEmail }).lean();
      } catch {}
    }
    if (!matchedEmp && Array.isArray(INITIAL_HR_DATA?.employees)) {
      matchedEmp = INITIAL_HR_DATA.employees.find(
        (e) => String(e?.email || '').toLowerCase().trim() === cleanEmail
      );
    }

    if (matchedEmp && matchedEmp.status !== 'Separated') {
      const assignedRole = userRolesMap.get(cleanEmail) || (CORE_OWNER_EMAILS.includes(cleanEmail) ? 'admin' : 'member');
      approvedEmailsSet.add(cleanEmail);
      userRolesMap.set(cleanEmail, normalizePortalRole(assignedRole));
      rejectedEmailsSet.delete(cleanEmail);
      const existing = userProfilesMap.get(cleanEmail) || {};
      userProfilesMap.set(cleanEmail, {
        ...existing,
        email: cleanEmail,
        name: existing.name || matchedEmp.fullName || cleanEmail.split('@')[0].toUpperCase(),
        avatar: existing.avatar || matchedEmp.avatarUrl || '',
        phone: existing.phone || matchedEmp.phone || '',
        designation: existing.designation || matchedEmp.designation || '',
        role: normalizePortalRole(assignedRole),
        isActive: true,
      });
      if (getIsMongoConnected()) {
        User.findOneAndUpdate(
          { email: cleanEmail },
          {
            $set: {
              email: cleanEmail,
              name: existing.name || matchedEmp.fullName || cleanEmail.split('@')[0].toUpperCase(),
              role: normalizePortalRole(assignedRole),
              isActive: true,
            },
          },
          { upsert: true }
        ).catch(() => {});
      }
      saveDiskStore();
      return true;
    }
  }

  return approvedEmailsSet.has(cleanEmail);
};

export const createAccessRequest = async ({ email, name, avatar, source = 'login' }) => {
  const cleanEmail = (email || '').toLowerCase().trim();
  if (!cleanEmail) {
    return { alreadyApproved: false, pending: false, request: null };
  }

  // Always check DB + memory before treating user as unapproved
  if (await isEmailApprovedAsync(cleanEmail)) {
    return { alreadyApproved: true };
  }

  // Check if a pending request already exists in DB or memory
  let existingDoc = null;
  if (getIsMongoConnected()) {
    try {
      existingDoc = await AccessRequest.findOne({ email: cleanEmail });
      if (existingDoc && existingDoc.status === 'pending') {
        existingDoc.name = name || existingDoc.name;
        if (avatar) existingDoc.avatar = avatar;
        existingDoc.read = false;
        await existingDoc.save();

        const item = toNotificationItem(existingDoc);
        upsertMemoryNotification(item);
        return { alreadyApproved: false, pending: true, request: item };
      }
    } catch (err) {
      console.warn('[createAccessRequest DB lookup error]:', err.message);
    }
  }

  const existingMemIndex = notificationsStore.findIndex(
    (n) => n.type === 'access_request' && n.email === cleanEmail && n.status === 'pending'
  );

  if (existingMemIndex !== -1 && !existingDoc) {
    notificationsStore[existingMemIndex].name = name || notificationsStore[existingMemIndex].name;
    if (avatar) notificationsStore[existingMemIndex].avatar = avatar;
    notificationsStore[existingMemIndex].read = false;
    saveDiskStore();
    return {
      alreadyApproved: false,
      pending: true,
      request: notificationsStore[existingMemIndex],
    };
  }

  const requestId = `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  let newRequest = {
    id: requestId,
    type: 'access_request',
    title: 'New Admin Access Request',
    message: `${name || cleanEmail} is requesting admin dashboard access.`,
    email: cleanEmail,
    name: name || cleanEmail.split('@')[0],
    avatar: avatar || '',
    source,
    status: 'pending',
    createdAt: new Date().toISOString(),
    read: false,
  };

  if (getIsMongoConnected()) {
    try {
      const savedDoc = await AccessRequest.findOneAndUpdate(
        { email: cleanEmail },
        {
          $set: {
            requestId: existingDoc?.requestId || requestId,
            email: cleanEmail,
            name: name || cleanEmail.split('@')[0],
            avatar: avatar || '',
            source,
            status: 'pending',
            read: false,
            rejectedAt: null,
          },
        },
        { upsert: true, new: true }
      );
      newRequest = toNotificationItem(savedDoc);
    } catch (err) {
      console.warn('[createAccessRequest DB save error]:', err.message);
    }
  }

  upsertMemoryNotification(newRequest);

  // Notify active admins via live WebSocket
  notifyNewAccessRequest(newRequest);

  return {
    alreadyApproved: false,
    pending: true,
    request: newRequest,
  };
};

export const approveAdminRequest = async (idOrEmail, approverEmail = '', targetRole = 'member') => {
  const rawTarget = String(idOrEmail || '').trim();
  const cleanTarget = rawTarget.toLowerCase();
  const assignedRole = normalizePortalRole(targetRole);

  let dbReq = null;
  if (getIsMongoConnected()) {
    try {
      dbReq = await AccessRequest.findOne({
        $or: [{ requestId: rawTarget }, { email: cleanTarget }],
      });
    } catch {}
  }

  const reqItem = notificationsStore.find(
    (n) => n.id === rawTarget || n.email === cleanTarget
  );

  const targetEmail = (dbReq?.email || reqItem?.email || cleanTarget).toLowerCase().trim();
  const targetName =
    dbReq?.name || reqItem?.name || targetEmail.split('@')[0].toUpperCase();
  const targetAvatar = dbReq?.avatar || reqItem?.avatar || '';

  // Permanently approve in memory + Redis + disk fallback
  approvedEmailsSet.add(targetEmail);
  rejectedEmailsSet.delete(targetEmail);
  deletedEmailsSet.delete(targetEmail);
  userRolesMap.set(targetEmail, assignedRole);
  userProfilesMap.set(targetEmail, {
    ...(userProfilesMap.get(targetEmail) || {}),
    email: targetEmail,
    name: targetName,
    role: assignedRole,
    isActive: true,
    avatar: targetAvatar,
  });

  const approvedAt = new Date();
  if (getIsMongoConnected()) {
    try {
      dbReq = await AccessRequest.findOneAndUpdate(
        { email: targetEmail },
        {
          $set: {
            requestId: dbReq?.requestId || reqItem?.id || `req-${Date.now()}`,
            email: targetEmail,
            name: targetName,
            avatar: targetAvatar,
            status: 'approved',
            assignedRole,
            read: true,
            approvedBy: approverEmail || 'admin',
            approvedAt,
          },
        },
        { upsert: true, new: true }
      );
    } catch (err) {
      console.warn('[Notification Service] AccessRequest approve DB error:', err.message);
    }
  }

  let persistedUser = null;
  if (getIsMongoConnected()) {
    try {
      persistedUser = await User.findOneAndUpdate(
        { email: targetEmail },
        {
          $set: {
            email: targetEmail,
            name: targetName,
            avatar: targetAvatar,
            role: assignedRole,
            isActive: true,
            lastLogin: approvedAt,
          },
          $setOnInsert: {
            passwordSet: false,
          },
        },
        { upsert: true, new: true }
      );
    } catch (err) {
      console.warn('[Notification Service] DB user update error:', err.message);
    }
  }

  upsertMemoryNotification({
    id: dbReq?.requestId || reqItem?.id || `req-${Date.now()}`,
    type: 'access_request',
    title: 'New Portal Access Request',
    message: `${targetName} is requesting portal access (${assignedRole}).`,
    email: targetEmail,
    name: targetName,
    avatar: targetAvatar,
    source: dbReq?.source || reqItem?.source || 'portal_request',
    status: 'approved',
    assignedRole,
    read: true,
    createdAt: (dbReq?.createdAt ? new Date(dbReq.createdAt) : reqItem?.createdAt ? new Date(reqItem.createdAt) : approvedAt).toISOString(),
    approvedAt: approvedAt.toISOString(),
  });

  // Generate valid session token + 10-year permanent grant preserving assigned role
  const jwtSecret = getJwtSecret();
  const approvedUser = {
    id: persistedUser?._id?.toString() || `user-${targetEmail}`,
    email: targetEmail,
    name: persistedUser?.name || targetName,
    role: assignedRole,
    avatar: persistedUser?.avatar || targetAvatar,
    passwordSet: Boolean(persistedUser?.passwordSet || userPasswordStore.has(targetEmail)),
  };

  const token = jwt.sign(
    {
      id: approvedUser.id,
      email: approvedUser.email,
      name: approvedUser.name,
      role: approvedUser.role,
    },
    jwtSecret,
    { expiresIn: '7d' }
  );

  const permanentGrantToken = signPermanentAdminGrant(targetEmail, assignedRole);

  // Notify candidate client and active admins in real time via WebSocket
  notifyRequestStatusChanged({
    email: targetEmail,
    status: 'approved',
    token,
    permanentGrantToken,
    user: approvedUser,
    message: `Access approved by administrator as ${assignedRole}. Your portal role is permanently saved.`,
  });

  return {
    success: true,
    email: targetEmail,
    role: assignedRole,
    permanentGrantToken,
    message: `Access approved for ${targetEmail} as ${assignedRole}.`,
  };
};

export const listPortalUsersAsync = async () => {
  await syncApprovedAdminsFromDb();
  const usersByEmail = new Map();

  let hrEmployees = [];
  if (getIsMongoConnected()) {
    try {
      hrEmployees = await HrEmployee.find().lean();
    } catch {}
  }
  if (!hrEmployees || hrEmployees.length === 0) {
    hrEmployees = INITIAL_HR_DATA.employees || [];
  }
  const empByEmail = new Map();
  for (const emp of hrEmployees) {
    const clean = String(emp?.email || '').toLowerCase().trim();
    if (clean) empByEmail.set(clean, emp);
  }

  for (const em of approvedEmailsSet) {
    if (!em || deletedEmailsSet.has(em)) continue;
    const prof = userProfilesMap.get(em) || {};
    const emp = empByEmail.get(em);
    const isDeactivated = rejectedEmailsSet.has(em) || prof.isActive === false || emp?.status === 'Separated';
    usersByEmail.set(em, {
      id: `user-${em}`,
      email: em,
      name: prof.name || emp?.fullName || em.split('@')[0].toUpperCase(),
      role: normalizePortalRole(userRolesMap.get(em) || prof.role || (CORE_OWNER_EMAILS.includes(em) ? 'admin' : 'member')),
      isActive: !isDeactivated,
      passwordSet: Boolean(prof.passwordSet || userPasswordStore.has(em)),
      isOwner: CORE_OWNER_EMAILS.includes(em),
      avatar: prof.avatar || emp?.avatarUrl || '',
      lastLogin: prof.lastLogin || '',
      employeeCode: emp?.employeeCode || '',
      department: emp?.department || '',
      designation: prof.designation || emp?.designation || '',
    });
  }

  // Also include suspended/managed profiles from userProfilesMap so they stay toggleable
  for (const [em, prof] of userProfilesMap.entries()) {
    if (!em || deletedEmailsSet.has(em) || usersByEmail.has(em)) continue;
    const emp = empByEmail.get(em);
    usersByEmail.set(em, {
      id: `user-${em}`,
      email: em,
      name: prof.name || emp?.fullName || em.split('@')[0].toUpperCase(),
      role: normalizePortalRole(userRolesMap.get(em) || prof.role || 'member'),
      isActive: prof.isActive !== false && !rejectedEmailsSet.has(em),
      passwordSet: Boolean(prof.passwordSet || userPasswordStore.has(em)),
      isOwner: CORE_OWNER_EMAILS.includes(em),
      avatar: prof.avatar || emp?.avatarUrl || '',
      lastLogin: prof.lastLogin || '',
      employeeCode: emp?.employeeCode || '',
      department: emp?.department || '',
      designation: prof.designation || emp?.designation || '',
    });
  }

  // Ensure every registered HrEmployee also appears cleanly in Portal Users & Roles
  for (const [clean, emp] of empByEmail.entries()) {
    if (deletedEmailsSet.has(clean) || usersByEmail.has(clean)) continue;
    const prof = userProfilesMap.get(clean) || {};
    const isDeactivated = rejectedEmailsSet.has(clean) || prof.isActive === false || emp.status === 'Separated';
    usersByEmail.set(clean, {
      id: `user-${clean}`,
      email: clean,
      name: prof.name || emp.fullName || clean.split('@')[0].toUpperCase(),
      role: normalizePortalRole(userRolesMap.get(clean) || prof.role || 'member'),
      isActive: !isDeactivated,
      passwordSet: Boolean(prof.passwordSet || userPasswordStore.has(clean)),
      isOwner: CORE_OWNER_EMAILS.includes(clean),
      avatar: prof.avatar || emp.avatarUrl || '',
      lastLogin: prof.lastLogin || '',
      employeeCode: emp.employeeCode || '',
      department: emp.department || '',
      designation: prof.designation || emp.designation || '',
    });
  }

  if (getIsMongoConnected()) {
    try {
      const dbUsers = await User.find().sort({ createdAt: -1 }).lean();
      for (const u of dbUsers) {
        if (!u?.email) continue;
        const clean = u.email.toLowerCase().trim();
        const emp = empByEmail.get(clean);
        usersByEmail.set(clean, {
          id: u._id?.toString() || `user-${clean}`,
          email: clean,
          name: u.name || emp?.fullName || clean.split('@')[0].toUpperCase(),
          role: normalizePortalRole(userRolesMap.get(clean) || u.role),
          isActive: u.isActive !== false && !rejectedEmailsSet.has(clean),
          passwordSet: Boolean(u.passwordSet || userPasswordStore.has(clean)),
          isOwner: CORE_OWNER_EMAILS.includes(clean),
          avatar: u.avatar || emp?.avatarUrl || '',
          lastLogin: u.lastLogin ? new Date(u.lastLogin).toISOString() : '',
          employeeCode: emp?.employeeCode || '',
          department: emp?.department || '',
          designation: u.designation || emp?.designation || '',
        });
      }
    } catch {}
  }

  return Array.from(usersByEmail.values()).sort((a, b) => {
    if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
    if (a.isOwner !== b.isOwner) return a.isOwner ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
};

export const createOrUpdatePortalUserAsync = async ({
  email,
  name,
  role = 'member',
  password,
  isActive = true,
}) => {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail) {
    throw new Error('Valid email is required.');
  }
  const normalizedRole = normalizePortalRole(role);
  const displayName = (name || '').trim() || cleanEmail.split('@')[0].toUpperCase();

  if (isActive === false && CORE_OWNER_EMAILS.includes(cleanEmail)) {
    throw new Error('Core studio owner account cannot be deactivated.');
  }

  if (password && String(password).length >= 6) {
    setUserPasswordForEmail(cleanEmail, String(password));
  }

  if (isActive !== false) {
    approvedEmailsSet.add(cleanEmail);
    rejectedEmailsSet.delete(cleanEmail);
    deletedEmailsSet.delete(cleanEmail);
  } else {
    approvedEmailsSet.delete(cleanEmail);
    rejectedEmailsSet.add(cleanEmail);
  }
  userRolesMap.set(cleanEmail, normalizedRole);

  const existingProf = userProfilesMap.get(cleanEmail) || {};
  userProfilesMap.set(cleanEmail, {
    ...existingProf,
    email: cleanEmail,
    name: displayName,
    role: normalizedRole,
    isActive: isActive !== false,
    passwordSet: Boolean(password || existingProf.passwordSet || userPasswordStore.has(cleanEmail)),
  });

  if (getIsMongoConnected()) {
    try {
      await User.findOneAndUpdate(
        { email: cleanEmail },
        {
          $set: {
            email: cleanEmail,
            name: displayName,
            role: normalizedRole,
            isActive: isActive !== false,
            ...(password && String(password).length >= 6 ? { password: String(password), passwordSet: true } : {}),
          },
        },
        { upsert: true, new: true }
      );
      await AccessRequest.findOneAndUpdate(
        { email: cleanEmail },
        {
          $set: {
            requestId: `req-direct-${Date.now()}`,
            email: cleanEmail,
            name: displayName,
            status: isActive !== false ? 'approved' : 'rejected',
            assignedRole: normalizedRole,
            read: true,
            approvedAt: new Date(),
          },
        },
        { upsert: true }
      );
    } catch (err) {
      console.warn('[PortalUser DB upsert error]:', err.message);
    }
  }

  saveDiskStore();
  return {
    id: `user-${cleanEmail}`,
    email: cleanEmail,
    name: displayName,
    role: normalizedRole,
    isActive: isActive !== false,
    passwordSet: Boolean(password || existingProf.passwordSet || userPasswordStore.has(cleanEmail)),
    isOwner: CORE_OWNER_EMAILS.includes(cleanEmail),
  };
};

export const updatePortalUserRoleAsync = async ({ email, role, isActive, actorEmail }) => {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail) throw new Error('Target email is required.');

  const allUsers = await listPortalUsersAsync();
  const target = allUsers.find((u) => u.email === cleanEmail);
  const nextRole = role ? normalizePortalRole(role) : (target?.role || 'member');
  const nextActive = typeof isActive === 'boolean' ? isActive : (target ? target.isActive : true);

  if (actorEmail && cleanEmail === actorEmail.toLowerCase().trim() && !nextActive) {
    throw new Error('You cannot deactivate your own active session account.');
  }

  const activeAdminsAfter = allUsers.filter((u) =>
    u.email === cleanEmail ? nextRole === 'admin' && nextActive : u.role === 'admin' && u.isActive
  );
  if (activeAdminsAfter.length === 0) {
    throw new Error('Cannot remove the last active Administrator from the portal.');
  }

  return createOrUpdatePortalUserAsync({
    email: cleanEmail,
    name: target?.name || cleanEmail.split('@')[0].toUpperCase(),
    role: nextRole,
    isActive: nextActive,
  });
};

export const deletePortalUserAsync = async ({ email, actorEmail }) => {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail) throw new Error('Target email is required.');

  if (CORE_OWNER_EMAILS.includes(cleanEmail)) {
    throw new Error('Core studio owner accounts cannot be deleted.');
  }
  if (actorEmail && cleanEmail === actorEmail.toLowerCase().trim()) {
    throw new Error('You cannot delete your own active session account.');
  }

  const allUsers = await listPortalUsersAsync();
  const activeAdminsAfter = allUsers.filter(
    (u) => u.email !== cleanEmail && u.role === 'admin' && u.isActive
  );
  if (activeAdminsAfter.length === 0) {
    throw new Error('Cannot delete the last active Administrator from the portal.');
  }

  approvedEmailsSet.delete(cleanEmail);
  rejectedEmailsSet.delete(cleanEmail);
  deletedEmailsSet.add(cleanEmail);
  userRolesMap.delete(cleanEmail);
  userProfilesMap.delete(cleanEmail);
  userPasswordStore.delete(cleanEmail);
  notificationsStore = notificationsStore.filter(
    (n) => String(n?.email || '').toLowerCase().trim() !== cleanEmail
  );

  if (getIsMongoConnected()) {
    try {
      await Promise.all([
        User.deleteMany({ email: cleanEmail }),
        AccessRequest.deleteMany({ email: cleanEmail }),
        HrEmployee.deleteMany({ email: cleanEmail }),
      ]);
    } catch (err) {
      console.warn('[PortalUser DB delete error]:', err.message);
    }
  }

  saveDiskStore();

  notifyRequestStatusChanged({
    email: cleanEmail,
    status: 'rejected',
    message: 'Your portal account has been deleted by an administrator.',
  });

  return {
    success: true,
    email: cleanEmail,
    message: `Account ${cleanEmail} permanently deleted.`,
  };
};

export const rejectAdminRequest = async (idOrEmail) => {
  const rawTarget = String(idOrEmail || '').trim();
  const cleanTarget = rawTarget.toLowerCase();

  let dbReq = null;
  if (getIsMongoConnected()) {
    try {
      dbReq = await AccessRequest.findOne({
        $or: [{ requestId: rawTarget }, { email: cleanTarget }],
      });
    } catch {}
  }

  const reqItem = notificationsStore.find(
    (n) => n.id === rawTarget || n.email === cleanTarget
  );

  const targetEmail = (dbReq?.email || reqItem?.email || cleanTarget).toLowerCase().trim();
  approvedEmailsSet.delete(targetEmail);
  rejectedEmailsSet.add(targetEmail);

  const rejectedAt = new Date();
  if (getIsMongoConnected()) {
    try {
      dbReq = await AccessRequest.findOneAndUpdate(
        { email: targetEmail },
        {
          $set: {
            requestId: dbReq?.requestId || reqItem?.id || `req-${Date.now()}`,
            email: targetEmail,
            name: dbReq?.name || reqItem?.name || targetEmail.split('@')[0],
            status: 'rejected',
            read: true,
            rejectedAt,
          },
        },
        { upsert: true, new: true }
      );

      await User.findOneAndUpdate(
        { email: targetEmail },
        { $set: { isActive: false } }
      );
    } catch (err) {
      console.warn('[Notification Service] AccessRequest reject DB error:', err.message);
    }
  }

  upsertMemoryNotification({
    id: dbReq?.requestId || reqItem?.id || `req-${Date.now()}`,
    type: 'access_request',
    title: 'New Admin Access Request',
    message: `${dbReq?.name || reqItem?.name || targetEmail} requested admin dashboard access.`,
    email: targetEmail,
    name: dbReq?.name || reqItem?.name || targetEmail.split('@')[0],
    avatar: dbReq?.avatar || reqItem?.avatar || '',
    source: dbReq?.source || reqItem?.source || 'portal_request',
    status: 'rejected',
    read: true,
    createdAt: (dbReq?.createdAt ? new Date(dbReq.createdAt) : reqItem?.createdAt ? new Date(reqItem.createdAt) : rejectedAt).toISOString(),
    rejectedAt: rejectedAt.toISOString(),
  });

  // Notify candidate client and active admins in real time via WebSocket
  notifyRequestStatusChanged({
    email: targetEmail,
    status: 'rejected',
    message: 'Your access request has been declined by an administrator.',
  });

  return {
    success: true,
    email: targetEmail,
    message: `Access rejected for ${targetEmail}.`,
  };
};

export const getAccessRequestStatus = async (email) => {
  const cleanEmail = (email || '').toLowerCase().trim();
  if (!cleanEmail) return { status: 'none' };

  let dbReq = null;
  if (getIsMongoConnected()) {
    try {
      dbReq = await AccessRequest.findOne({ email: cleanEmail }).lean();
    } catch {}
  }

  // First check whether user has permanent admin approval
  if (await isEmailApprovedAsync(cleanEmail)) {
    const reqInfo = dbReq
      ? toNotificationItem(dbReq)
      : notificationsStore.find((n) => n.type === 'access_request' && n.email === cleanEmail) || null;
    return {
      status: 'approved',
      request: reqInfo,
    };
  }

  if (dbReq) {
    const item = toNotificationItem(dbReq);
    upsertMemoryNotification(item);
    return {
      status: item.status,
      request: item,
    };
  }

  const reqItem = notificationsStore.find(
    (n) => n.type === 'access_request' && n.email === cleanEmail
  );

  if (reqItem) {
    return {
      status: reqItem.status, // 'pending' | 'approved' | 'rejected'
      request: reqItem,
    };
  }

  return { status: 'none' };
};

export const getNotificationsList = async () => {
  if (getIsMongoConnected()) {
    await syncApprovedAdminsFromDb();
  }
  const unreadCount = notificationsStore.filter((n) => !n.read).length;
  return {
    notifications: notificationsStore,
    hasUnread: unreadCount > 0,
    unreadCount,
  };
};

export const markNotificationsAsRead = async () => {
  notificationsStore.forEach((n) => {
    n.read = true;
  });
  saveDiskStore();

  if (getIsMongoConnected()) {
    try {
      await AccessRequest.updateMany({ read: false }, { $set: { read: true } });
    } catch (err) {
      console.warn('[Notification MarkRead DB Error]:', err.message);
    }
  }

  return { success: true, hasUnread: false, unreadCount: 0 };
};
