import { Router } from 'express';
import {
  getNotifications,
  markRead,
  approveRequest,
  rejectRequest,
  getPortalUsers,
  createPortalUser,
  updatePortalUserRole,
  deletePortalUser,
} from '../controllers/notificationController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/notifications', getNotifications);
router.post('/notifications/mark-read', markRead);
router.post('/notifications/approve', approveRequest);
router.post('/notifications/reject', rejectRequest);

// Portal Users & Role Management (Admin Only)
router.get('/users', getPortalUsers);
router.post('/users', createPortalUser);
router.patch('/users/role', updatePortalUserRole);
router.delete('/users', deletePortalUser);
router.delete('/users/:email', deletePortalUser);

export default router;
