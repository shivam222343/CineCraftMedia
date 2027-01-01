import {
  getNotificationsList,
  markNotificationsAsRead,
  approveAdminRequest,
  rejectAdminRequest,
  listPortalUsersAsync,
  createOrUpdatePortalUserAsync,
  updatePortalUserRoleAsync,
  deletePortalUserAsync,
} from '../services/notificationService.js';
import { ensureEmployeeForPortalUserAsync, removeEmployeeByEmailLocal } from './hrmsController.js';

export const getNotifications = async (req, res) => {
  try {
    const data = await getNotificationsList();
    res.json({
      success: true,
      ...data,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const markRead = async (req, res) => {
  try {
    const data = await markNotificationsAsRead();
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const approveRequest = async (req, res) => {
  try {
    const { id, email, idOrEmail, role } = req.body;
    const target = id || email || idOrEmail;
    if (!target) {
      return res.status(400).json({ success: false, message: 'Request id or email is required.' });
    }
    const result = await approveAdminRequest(target, req.user?.email || '', role === 'admin' ? 'admin' : 'member');
    if (result?.success && result?.email) {
      await ensureEmployeeForPortalUserAsync({
        email: result.email,
        name: result.email.split('@')[0],
        role: result.role || 'member',
      }).catch(() => {});
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const rejectRequest = async (req, res) => {
  try {
    const { id, email, idOrEmail } = req.body;
    const target = id || email || idOrEmail;
    if (!target) {
      return res.status(400).json({ success: false, message: 'Request id or email is required.' });
    }
    const result = await rejectAdminRequest(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPortalUsers = async (req, res) => {
  try {
    const users = await listPortalUsersAsync();
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createPortalUser = async (req, res) => {
  try {
    const { email, name, role, password } = req.body || {};
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required.' });
    }
    const user = await createOrUpdatePortalUserAsync({
      email,
      name,
      role: role === 'admin' ? 'admin' : 'member',
      password,
      isActive: true,
    });
    await ensureEmployeeForPortalUserAsync({
      email: user.email,
      name: user.name,
      role: user.role,
    }).catch(() => {});
    res.status(201).json({ success: true, user });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updatePortalUserRole = async (req, res) => {
  try {
    const { email, role, isActive } = req.body || {};
    const targetEmail = email || req.params.email;
    if (!targetEmail) {
      return res.status(400).json({ success: false, message: 'User email is required.' });
    }
    const user = await updatePortalUserRoleAsync({
      email: decodeURIComponent(targetEmail),
      role,
      isActive,
      actorEmail: req.user?.email,
    });
    res.json({ success: true, user });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deletePortalUser = async (req, res) => {
  try {
    const rawEmail = req.params?.email || req.body?.email || req.query?.email;
    if (!rawEmail) {
      return res.status(400).json({ success: false, message: 'Target user email is required.' });
    }
    const cleanEmail = decodeURIComponent(String(rawEmail)).toLowerCase().trim();
    const result = await deletePortalUserAsync({
      email: cleanEmail,
      actorEmail: req.user?.email,
    });
    removeEmployeeByEmailLocal(cleanEmail);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
