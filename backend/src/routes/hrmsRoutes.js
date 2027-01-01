import { Router } from 'express';
import { requireAuth, requireAdmin, requireMemberOrAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import {
  getHrOverview,
  getEmployees,
  createEmployee,
  updateEmployee,
  updateEmployeeLifecycle,
  deleteEmployee,
  getAttendance,
  markOrClockAttendance,
  handleRegularizationDecision,
  createShift,
  createLeaveRequest,
  updateLeaveStatus,
  createHoliday,
  deleteHoliday,
  runMonthlyPayroll,
  updatePayrollStatus,
  createExpenseClaim,
  updateExpenseStatus,
  createGoal,
  updateGoal,
  updateAppraisal,
  createJobRequisition,
  createCandidate,
  updateCandidateStage,
  convertCandidateToEmployee,
  createAsset,
  assignOrReturnAsset,
  createTicket,
  updateTicket,
  createAnnouncement,
  interactAnnouncement,
  createMeeting,
  updateMeeting,
  createPolicy,
  addFeedImage,
  uploadFeedImage,
  deleteFeedImage,
  addBadge,
  uploadBadge,
  deleteBadge,
} from '../controllers/hrmsController.js';

const router = Router();

// Both Members & Admins can access HROne portal endpoints; admin-only mutations are guarded individually
router.use('/admin/hr', requireAuth, requireMemberOrAdmin);

// Unified HR Command Overview Snapshot (automatically scoped on backend by req.user.role)
router.get('/admin/hr/overview', getHrOverview);

// Workforce & Core HR
router.get('/admin/hr/employees', getEmployees);
router.post('/admin/hr/employees', requireAdmin, createEmployee);
router.put('/admin/hr/employees/:id', requireAdmin, updateEmployee);
router.patch('/admin/hr/employees/:id/lifecycle', requireAdmin, updateEmployeeLifecycle);
router.delete('/admin/hr/employees/:id', requireAdmin, deleteEmployee);

// Attendance & Shifts
router.get('/admin/hr/attendance', getAttendance);
router.post('/admin/hr/attendance/mark', markOrClockAttendance);
router.patch('/admin/hr/attendance/regularize/:id', requireAdmin, handleRegularizationDecision);
router.post('/admin/hr/shifts', requireAdmin, createShift);

// Leaves & Holidays
router.post('/admin/hr/leaves', createLeaveRequest);
router.patch('/admin/hr/leaves/:id/status', requireAdmin, updateLeaveStatus);
router.post('/admin/hr/holidays', requireAdmin, createHoliday);
router.delete('/admin/hr/holidays/:id', requireAdmin, deleteHoliday);

// Payroll & Expenses
router.post('/admin/hr/payroll/run', requireAdmin, runMonthlyPayroll);
router.patch('/admin/hr/payroll/:id/status', requireAdmin, updatePayrollStatus);
router.post('/admin/hr/expenses', createExpenseClaim);
router.patch('/admin/hr/expenses/:id/status', requireAdmin, updateExpenseStatus);

// Performance (OKRs / Appraisals) & Recruitment (ATS)
router.post('/admin/hr/goals', createGoal);
router.patch('/admin/hr/goals/:id', updateGoal);
router.patch('/admin/hr/appraisals/:id', requireAdmin, updateAppraisal);
router.post('/admin/hr/jobs', requireAdmin, createJobRequisition);
router.post('/admin/hr/candidates', createCandidate);
router.patch('/admin/hr/candidates/:id/stage', requireAdmin, updateCandidateStage);
router.post('/admin/hr/candidates/:id/convert', requireAdmin, convertCandidateToEmployee);

// Assets, Helpdesk, Policies, Engagement, Feed Gallery & Meetings
router.post('/admin/hr/assets', requireAdmin, createAsset);
router.patch('/admin/hr/assets/:id/assign', requireAdmin, assignOrReturnAsset);
router.post('/admin/hr/tickets', createTicket);
router.patch('/admin/hr/tickets/:id', requireAdmin, updateTicket);
router.post('/admin/hr/announcements', createAnnouncement);
router.patch('/admin/hr/announcements/:id/interact', interactAnnouncement);
router.post('/admin/hr/feed-images', requireAdmin, addFeedImage);
router.post('/admin/hr/feed-images/upload', requireAdmin, upload.single('image'), uploadFeedImage);
router.delete('/admin/hr/feed-images/:id', requireAdmin, deleteFeedImage);
router.post('/admin/hr/badges', requireAdmin, addBadge);
router.post('/admin/hr/badges/upload', requireAdmin, upload.single('badge'), uploadBadge);
router.delete('/admin/hr/badges/:id', requireAdmin, deleteBadge);
router.post('/admin/hr/meetings', createMeeting);
router.patch('/admin/hr/meetings/:id', updateMeeting);
router.post('/admin/hr/policies', requireAdmin, createPolicy);

export default router;
