import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AccessRequest } from '../models/AccessRequest.js';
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
  REQUESTS: 'ccm:auth:access_requests:v1',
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

const approvedEmailsSet = new Set([...CORE_OWNER_EMAILS, ...envAllowed]);
const rejectedEmailsSet = new Set();

const getJwtSecret = () =>
  process.env.JWT_SECRET || 'super_secret_jwt_key_cinecraft_2026_change_in_production';

export const signPermanentAdminGrant = (email) => {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail) return null;
  return jwt.sign(
    {
      email: cleanEmail,
      role: 'admin',
      permanent: true,
      type: 'permanent_admin_grant',
    },
    getJwtSecret(),
    { expiresIn: '3650d' }
  );
};

export const verifyPermanentAdminGrant = (tokenOrList, expectedEmail) => {
  const cleanExpected = String(expectedEmail || '').toLowerCase().trim();
  if (!cleanExpected || !tokenOrList) return false;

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
        return true;
      }
    } catch {
      // Ignore invalid/expired token candidate
    }
  }
  return false;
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

    if (Array.isArray(parsed?.rejectedEmails)) {
      for (const email of parsed.rejectedEmails) {
        const clean = String(email || '').toLowerCase().trim();
        if (clean && !approvedEmailsSet.has(clean)) rejectedEmailsSet.add(clean);
      }
    }

    if (Array.isArray(parsed?.requests)) {
      const normalized = parsed.requests.filter((n) => n && n.type === 'access_request' && n.email);
      for (const reqItem of normalized) {
        const clean = String(reqItem.email).toLowerCase().trim();
        if (reqItem.status === 'approved') {
          approvedEmailsSet.add(clean);
          rejectedEmailsSet.delete(clean);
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
    await Promise.all([
      client.set(REDIS_KEYS.APPROVED, JSON.stringify(Array.from(approvedEmailsSet))),
      client.set(REDIS_KEYS.REJECTED, JSON.stringify(Array.from(rejectedEmailsSet))),
      client.set(REDIS_KEYS.REQUESTS, JSON.stringify(accessRequestsOnly)),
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
    const [rawApproved, rawRejected, rawReqs] = await Promise.all([
      client.get(REDIS_KEYS.APPROVED),
      client.get(REDIS_KEYS.REJECTED),
      client.get(REDIS_KEYS.REQUESTS),
    ]);

    if (rawApproved) {
      const arr = JSON.parse(rawApproved);
      if (Array.isArray(arr)) {
        for (const em of arr) {
          const clean = String(em || '').toLowerCase().trim();
          if (clean) approvedEmailsSet.add(clean);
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
    const [dbAdmins, dbRequests] = await Promise.all([
      User.find({ role: { $in: ['admin', 'superadmin'] }, isActive: { $ne: false } }).select('email').lean(),
      AccessRequest.find().sort({ createdAt: -1 }).lean(),
    ]);

    for (const adm of dbAdmins) {
      if (adm?.email) approvedEmailsSet.add(adm.email.toLowerCase().trim());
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

export const isEmailApprovedAsync = async (email, permanentGrantTokens = []) => {
  if (!email) return false;
  const cleanEmail = email.toLowerCase().trim();

  if (approvedEmailsSet.has(cleanEmail)) return true;

  await loadFromRedis();
  if (approvedEmailsSet.has(cleanEmail)) return true;

  let explicitlyRevoked = rejectedEmailsSet.has(cleanEmail);

  if (getIsMongoConnected()) {
    try {
      const dbUser = await User.findOne({ email: cleanEmail }).lean();
      if (dbUser) {
        if (dbUser.isActive === false) {
          explicitlyRevoked = true;
          rejectedEmailsSet.add(cleanEmail);
        } else if (dbUser.role === 'admin' || dbUser.role === 'superadmin') {
          approvedEmailsSet.add(cleanEmail);
          rejectedEmailsSet.delete(cleanEmail);
          saveDiskStore();
          return true;
        }
      }

      const dbReq = await AccessRequest.findOne({ email: cleanEmail }).lean();
      if (dbReq?.status === 'approved') {
        approvedEmailsSet.add(cleanEmail);
        rejectedEmailsSet.delete(cleanEmail);
        await User.findOneAndUpdate(
          { email: cleanEmail },
          {
            $set: {
              email: cleanEmail,
              name: dbReq.name || cleanEmail.split('@')[0].toUpperCase(),
              avatar: dbReq.avatar || '',
              role: 'admin',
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

  // Fallback for stateless server restarts (e.g. Render sleep): verify signed permanent admin grant
  if (!explicitlyRevoked && verifyPermanentAdminGrant(permanentGrantTokens, cleanEmail)) {
    approvedEmailsSet.add(cleanEmail);
    rejectedEmailsSet.delete(cleanEmail);
    if (getIsMongoConnected()) {
      User.findOneAndUpdate(
        { email: cleanEmail },
        {
          $set: {
            email: cleanEmail,
            name: cleanEmail.split('@')[0].toUpperCase(),
            role: 'admin',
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

export const approveAdminRequest = async (idOrEmail, approverEmail = '') => {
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
  const targetName =
    dbReq?.name || reqItem?.name || targetEmail.split('@')[0].toUpperCase();
  const targetAvatar = dbReq?.avatar || reqItem?.avatar || '';

  // Permanently approve in memory + Redis + disk fallback
  approvedEmailsSet.add(targetEmail);
  rejectedEmailsSet.delete(targetEmail);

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
            role: 'admin',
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
    title: 'New Admin Access Request',
    message: `${targetName} is requesting admin dashboard access.`,
    email: targetEmail,
    name: targetName,
    avatar: targetAvatar,
    source: dbReq?.source || reqItem?.source || 'portal_request',
    status: 'approved',
    read: true,
    createdAt: (dbReq?.createdAt ? new Date(dbReq.createdAt) : reqItem?.createdAt ? new Date(reqItem.createdAt) : approvedAt).toISOString(),
    approvedAt: approvedAt.toISOString(),
  });

  // Generate valid session token + 10-year permanent admin grant for approved admin
  const jwtSecret = getJwtSecret();
  const approvedUser = {
    id: persistedUser?._id?.toString() || `user-${targetEmail}`,
    email: targetEmail,
    name: persistedUser?.name || targetName,
    role: persistedUser?.role || 'admin',
    avatar: persistedUser?.avatar || targetAvatar,
    passwordSet: Boolean(persistedUser?.passwordSet),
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

  const permanentGrantToken = signPermanentAdminGrant(targetEmail);

  // Notify candidate client and active admins in real time via WebSocket
  notifyRequestStatusChanged({
    email: targetEmail,
    status: 'approved',
    token,
    permanentGrantToken,
    user: approvedUser,
    message: 'Access approved by administrator. Your admin role is permanently enabled.',
  });

  return {
    success: true,
    email: targetEmail,
    permanentGrantToken,
    message: `Access approved for ${targetEmail}. User is now permanently authorized as admin.`,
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
