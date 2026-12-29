import {
  getNotificationsList,
  markNotificationsAsRead,
  approveAdminRequest,
  rejectAdminRequest,
} from '../services/notificationService.js';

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
    const { id, email, idOrEmail } = req.body;
    const target = id || email || idOrEmail;
    if (!target) {
      return res.status(400).json({ success: false, message: 'Request id or email is required.' });
    }
    const result = await approveAdminRequest(target, req.user?.email || '');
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
