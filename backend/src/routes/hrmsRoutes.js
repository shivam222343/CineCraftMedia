import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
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
} from '../controllers/hrmsController.js';

const router = Router();

router.use('/admin/hr', requireAuth, requireAdmin);

// Unified HR Command Overview Snapshot
router.get('/admin/hr/overview', getHrOverview);

// Workforce & Core HR
router.get('/admin/hr/employees', getEmployees);
router.post('/admin/hr/employees', createEmployee);
router.put('/admin/hr/employees/:id', updateEmployee);
router.patch('/admin/hr/employees/:id/lifecycle', updateEmployeeLifecycle);
router.delete('/admin/hr/employees/:id', deleteEmployee);

// Attendance & Shifts
router.get('/admin/hr/attendance', getAttendance);
router.post('/admin/hr/attendance/mark', markOrClockAttendance);
router.patch('/admin/hr/attendance/regularize/:id', handleRegularizationDecision);
router.post('/admin/hr/shifts', createShift);

// Leaves & Holidays
router.post('/admin/hr/leaves', createLeaveRequest);
router.patch('/admin/hr/leaves/:id/status', updateLeaveStatus);
router.post('/admin/hr/holidays', createHoliday);
router.delete('/admin/hr/holidays/:id', deleteHoliday);

// Payroll & Expenses
router.post('/admin/hr/payroll/run', runMonthlyPayroll);
router.patch('/admin/hr/payroll/:id/status', updatePayrollStatus);
router.post('/admin/hr/expenses', createExpenseClaim);
router.patch('/admin/hr/expenses/:id/status', updateExpenseStatus);

// Performance (OKRs / Appraisals) & Recruitment (ATS)
router.post('/admin/hr/goals', createGoal);
router.patch('/admin/hr/goals/:id', updateGoal);
router.patch('/admin/hr/appraisals/:id', updateAppraisal);
router.post('/admin/hr/jobs', createJobRequisition);
router.post('/admin/hr/candidates', createCandidate);
router.patch('/admin/hr/candidates/:id/stage', updateCandidateStage);
router.post('/admin/hr/candidates/:id/convert', convertCandidateToEmployee);

// Assets, Helpdesk, Policies, Engagement & Meetings
router.post('/admin/hr/assets', createAsset);
router.patch('/admin/hr/assets/:id/assign', assignOrReturnAsset);
router.post('/admin/hr/tickets', createTicket);
router.patch('/admin/hr/tickets/:id', updateTicket);
router.post('/admin/hr/announcements', createAnnouncement);
router.patch('/admin/hr/announcements/:id/interact', interactAnnouncement);
router.post('/admin/hr/meetings', createMeeting);
router.patch('/admin/hr/meetings/:id', updateMeeting);
router.post('/admin/hr/policies', createPolicy);

export default router;
