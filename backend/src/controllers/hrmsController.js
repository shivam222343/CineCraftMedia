import mongoose from 'mongoose';
import { getIsMongoConnected } from '../config/db.js';
import { INITIAL_HR_DATA } from '../services/hrmsSeed.js';
import {
  getUserProfileInfo,
  listPortalUsersAsync,
  createOrUpdatePortalUserAsync,
  updatePortalUserRoleAsync,
  deletePortalUserAsync,
  isEmailDeleted,
  normalizePortalRole,
} from '../services/notificationService.js';
import { notifyFeedPostUpdated } from '../services/socketService.js';
import {
  HrEmployee,
  HrAttendance,
  HrShift,
  HrLeaveRequest,
  HrLeavePolicy,
  HrHoliday,
  HrPayrollRun,
  HrExpenseClaim,
  HrGoal,
  HrAppraisal,
  HrJobRequisition,
  HrCandidate,
  HrAsset,
  HrTicket,
  HrAnnouncement,
  HrMeeting,
  HrPolicy,
  HrFeedImage,
  HrBadge,
} from '../models/HrmsModels.js';

// Deep clone in-memory store for failover / instant responsiveness
const memoryHr = JSON.parse(JSON.stringify(INITIAL_HR_DATA));
let seedChecked = false;
let feedImagesSeedChecked = false;
let badgesSeedChecked = false;

const isPortalAdmin = (user) => {
  const role = (user?.role || '').toLowerCase();
  return role === 'admin' || role === 'superadmin';
};

const sanitizeEmployeeForMember = (emp, userEmail) => {
  const isSelf = (emp.email || '').toLowerCase().trim() === userEmail;
  if (isSelf) return emp;
  return {
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    fullName: emp.fullName,
    email: emp.email,
    phone: emp.phone,
    department: emp.department,
    designation: emp.designation,
    reportingManagerId: emp.reportingManagerId,
    reportingManagerName: emp.reportingManagerName,
    workLocation: emp.workLocation,
    employmentType: emp.employmentType,
    status: emp.status,
    dateOfJoining: emp.dateOfJoining,
    dob: emp.dob,
    gender: emp.gender,
    shiftId: emp.shiftId,
    shiftName: emp.shiftName,
    avatarColor: emp.avatarColor,
    avatarUrl: emp.avatarUrl || '',
    portalRole: emp.portalRole || 'member',
    portalActive: emp.portalActive !== false,
    isOwner: Boolean(emp.isOwner),
  };
};

const scopeHrSnapshotForRole = (snapshot, reqUser) => {
  if (isPortalAdmin(reqUser)) return snapshot;
  const userEmail = (reqUser?.email || '').toLowerCase().trim();
  const userName = (reqUser?.name || '').toLowerCase().trim();
  const selfEmp = (snapshot.employees || []).find(
    (e) => (e.email || '').toLowerCase().trim() === userEmail
  );
  const selfId = selfEmp?.id || `self-${userEmail}`;

  return {
    ...snapshot,
    employees: (snapshot.employees || []).map((e) => sanitizeEmployeeForMember(e, userEmail)),
    leaves: (snapshot.leaves || []).filter(
      (l) => l.employeeId === selfId || l.status === 'Approved'
    ),
    payrollRuns: (snapshot.payrollRuns || []).map((run) => {
      const ownEntries = (run.entries || []).filter(
        (en) => en.employeeId === selfId || (en.employeeName || '').toLowerCase() === userName
      );
      const totalGross = ownEntries.reduce((acc, en) => acc + (en.grossPay || 0), 0);
      const totalDeductions = ownEntries.reduce((acc, en) => acc + (en.totalDeductions || 0), 0);
      const totalNetPay = ownEntries.reduce((acc, en) => acc + (en.netPay || 0), 0);
      return {
        ...run,
        employeeCount: ownEntries.length,
        totalGross,
        totalDeductions,
        totalNetPay,
        entries: ownEntries,
      };
    }),
    expenses: (snapshot.expenses || []).filter(
      (ex) => ex.employeeId === selfId || (ex.employeeName || '').toLowerCase() === userName
    ),
    appraisals: (snapshot.appraisals || []).filter(
      (ap) => ap.employeeId === selfId || (ap.employeeName || '').toLowerCase() === userName
    ),
    candidates: (snapshot.candidates || []).map((c) => {
      const isReferredByUser = (c.referredBy || '').toLowerCase() === userName;
      if (isReferredByUser) return c;
      return {
        id: c.id,
        name: c.name,
        appliedJobId: c.appliedJobId,
        appliedRole: c.appliedRole,
        stage: c.stage,
        referredBy: c.referredBy,
        source: c.source,
        rating: c.rating,
        createdAt: c.createdAt,
      };
    }),
    assets: (snapshot.assets || []).filter((a) => a.assignedToId === selfId),
    tickets: (snapshot.tickets || []).filter(
      (t) => t.employeeId === selfId || (t.employeeName || '').toLowerCase() === userName
    ),
  };
};

const idFilter = (id) => {
  if (mongoose.Types.ObjectId.isValid(id)) {
    return { $or: [{ id }, { _id: id }] };
  }
  return { id };
};

const ensureSeeded = async () => {
  if (!getIsMongoConnected() || seedChecked) return;
  seedChecked = true;
  try {
    const count = await HrEmployee.countDocuments();
    if (count === 0) {
      await Promise.all([
        HrShift.insertMany(INITIAL_HR_DATA.shifts).catch(() => {}),
        HrEmployee.insertMany(INITIAL_HR_DATA.employees).catch(() => {}),
        HrAttendance.insertMany(INITIAL_HR_DATA.attendance).catch(() => {}),
        HrLeavePolicy.insertMany(INITIAL_HR_DATA.leavePolicies).catch(() => {}),
        HrLeaveRequest.insertMany(INITIAL_HR_DATA.leaves).catch(() => {}),
        HrHoliday.insertMany(INITIAL_HR_DATA.holidays).catch(() => {}),
        HrPayrollRun.insertMany(INITIAL_HR_DATA.payrollRuns).catch(() => {}),
        HrExpenseClaim.insertMany(INITIAL_HR_DATA.expenses).catch(() => {}),
        HrGoal.insertMany(INITIAL_HR_DATA.goals).catch(() => {}),
        HrAppraisal.insertMany(INITIAL_HR_DATA.appraisals).catch(() => {}),
        HrJobRequisition.insertMany(INITIAL_HR_DATA.jobs).catch(() => {}),
        HrCandidate.insertMany(INITIAL_HR_DATA.candidates).catch(() => {}),
        HrAsset.insertMany(INITIAL_HR_DATA.assets).catch(() => {}),
        HrTicket.insertMany(INITIAL_HR_DATA.tickets).catch(() => {}),
        HrAnnouncement.insertMany(INITIAL_HR_DATA.announcements).catch(() => {}),
        HrMeeting.insertMany(INITIAL_HR_DATA.meetings).catch(() => {}),
        HrPolicy.insertMany(INITIAL_HR_DATA.policies).catch(() => {}),
        HrFeedImage.insertMany(INITIAL_HR_DATA.feedImages || []).catch(() => {}),
      ]);
      console.log('[HRMS] Seeded initial HROne enterprise dataset into MongoDB.');
    }
    if (!feedImagesSeedChecked && Array.isArray(INITIAL_HR_DATA.feedImages) && INITIAL_HR_DATA.feedImages.length > 0) {
      feedImagesSeedChecked = true;
      const imgCount = await HrFeedImage.countDocuments();
      if (imgCount === 0) {
        await HrFeedImage.insertMany(INITIAL_HR_DATA.feedImages).catch(() => {});
      }
    }
    if (!badgesSeedChecked && Array.isArray(INITIAL_HR_DATA.badges) && INITIAL_HR_DATA.badges.length > 0) {
      badgesSeedChecked = true;
      const badgeCount = await HrBadge.countDocuments();
      if (badgeCount === 0) {
        await HrBadge.insertMany(INITIAL_HR_DATA.badges).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('[HRMS Seed Warning]', err.message);
  }
};

// Helper to query MongoDB or fallback cleanly to memory
const listCollection = async (Model, memKey, sortObj = { createdAt: -1 }) => {
  if (getIsMongoConnected()) {
    try {
      await ensureSeeded();
      const rows = await Model.find().sort(sortObj).lean();
      return rows.map((r) => ({ ...r, id: r.id || r._id?.toString() }));
    } catch (err) {
      console.warn(`[HRMS DB Warning] list ${memKey}:`, err.message);
    }
  }
  return memoryHr[memKey];
};

// Helper: Calculate Salary Structure from Annual CTC
const buildSalaryFromCtc = (annualCtc) => {
  const ctc = Number(annualCtc) || 1200000;
  const monthlyGross = Math.round(ctc / 12);
  const basicMonthly = Math.round(monthlyGross * 0.5);
  const hraMonthly = Math.round(monthlyGross * 0.25);
  const specialAllowance = Math.max(0, monthlyGross - basicMonthly - hraMonthly);
  const pfDeduction = 1800;
  const professionalTax = 200;
  const tdsMonthly = ctc > 1500000 ? Math.round(monthlyGross * 0.1) : ctc > 900000 ? Math.round(monthlyGross * 0.05) : 0;
  return { annualCtc: ctc, basicMonthly, hraMonthly, specialAllowance, pfDeduction, professionalTax, tdsMonthly };
};

const getNextEmployeeCode = (currentEmps = []) => {
  let maxNum = 0;
  for (const e of currentEmps) {
    const match = String(e?.employeeCode || '').match(/CCM-(\d+)/i);
    if (match) maxNum = Math.max(maxNum, parseInt(match[1], 10));
  }
  return `CCM-${String(Math.max(maxNum + 1, currentEmps.length + 1)).padStart(3, '0')}`;
};

// Ensure any portal user / admin created via Portal Users or Approval exists in Workforce Directory too
export const ensureEmployeeForPortalUserAsync = async ({
  email,
  name,
  role = 'member',
  designation,
  department,
  avatar,
}) => {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail) return null;

  let existing = memoryHr.employees.find(
    (e) => String(e.email || '').toLowerCase().trim() === cleanEmail
  );
  if (!existing && getIsMongoConnected()) {
    try {
      await ensureSeeded();
      existing = await HrEmployee.findOne({ email: cleanEmail }).lean();
    } catch {}
  }

  if (existing) {
    return existing;
  }

  const normalizedRole = normalizePortalRole(role);
  const fullName = (name || '').trim() || cleanEmail.split('@')[0].toUpperCase();
  const parts = fullName.split(/\s+/);
  const firstName = parts[0] || fullName;
  const lastName = parts.slice(1).join(' ');
  const currentEmps = await listCollection(HrEmployee, 'employees');

  const newEmp = {
    id: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    employeeCode: getNextEmployeeCode(currentEmps),
    firstName,
    lastName,
    fullName,
    email: cleanEmail,
    phone: '+91 98000 00000',
    department: department || (normalizedRole === 'admin' ? 'Leadership & Administration' : 'Direction & Production'),
    designation: designation || (normalizedRole === 'admin' ? 'Portal Administrator' : 'Studio Member'),
    reportingManagerId: '',
    reportingManagerName: 'Board of Directors',
    workLocation: 'Mumbai Studio HQ',
    employmentType: 'Full-Time',
    status: 'Active',
    dateOfJoining: new Date().toISOString().split('T')[0],
    dob: '',
    gender: 'Prefer not to say',
    shiftId: 'shift-general',
    shiftName: 'Studio General Shift',
    avatarColor: normalizedRole === 'admin' ? '#ff5121' : '#055dff',
    avatarUrl: avatar || '',
    bankDetails: { bankName: 'HDFC Bank', accountNumber: '', ifsc: '', pan: '', uan: '' },
    salaryStructure: {
      annualCtc: 0,
      basicMonthly: 0,
      hraMonthly: 0,
      specialAllowance: 0,
      pfDeduction: 0,
      professionalTax: 0,
      tdsMonthly: 0,
    },
    leaveBalances: { casual: 12, sick: 10, earned: 15, compOff: 0 },
    onboardingChecklist: [
      { id: 'ob-1', label: 'Portal Login Access Provisioned', completed: true },
    ],
    documents: [],
    separation: { clearanceStatus: 'None' },
  };

  if (getIsMongoConnected()) {
    try {
      await HrEmployee.create(newEmp);
    } catch {}
  }
  if (!memoryHr.employees.some((e) => String(e.email || '').toLowerCase().trim() === cleanEmail)) {
    memoryHr.employees.push(newEmp);
  }
  return newEmp;
};

// Merge HrEmployees with all Admins & Portal Users so both roles and members appear in directory
const mergeDirectoryWithPortalUsers = async (employees) => {
  const portalUsers = await listPortalUsersAsync().catch(() => []);
  const portalByEmail = new Map();
  for (const pu of portalUsers) {
    if (pu?.email) portalByEmail.set(pu.email.toLowerCase().trim(), pu);
  }

  const seenEmails = new Set();
  const merged = (employees || [])
    .filter((emp) => !isEmailDeleted(emp?.email))
    .map((emp) => {
      const clean = String(emp?.email || '').toLowerCase().trim();
      if (clean) seenEmails.add(clean);
      const prof = getUserProfileInfo(clean);
      const pu = portalByEmail.get(clean);
      return {
        ...emp,
        avatarUrl: prof?.avatar || emp.avatarUrl || pu?.avatar || '',
        portalRole: pu?.role || 'member',
        portalActive: pu ? pu.isActive : emp.status !== 'Separated',
        isOwner: Boolean(pu?.isOwner),
        passwordSet: Boolean(pu?.passwordSet),
      };
    });

  let adminSeq = 1;
  for (const pu of portalUsers) {
    const clean = String(pu?.email || '').toLowerCase().trim();
    if (!clean || isEmailDeleted(clean) || seenEmails.has(clean)) continue;
    seenEmails.add(clean);
    const fullName = pu.name || clean.split('@')[0].toUpperCase();
    const parts = fullName.split(/\s+/);
    const code = pu.role === 'admin' ? `ADM-${String(adminSeq++).padStart(3, '0')}` : `CCM-U${adminSeq++}`;
    merged.push({
      id: `emp-portal-${clean.replace(/[^a-z0-9]/g, '-')}`,
      employeeCode: pu.employeeCode || code,
      firstName: parts[0] || fullName,
      lastName: parts.slice(1).join(' '),
      fullName,
      email: clean,
      phone: '',
      department: pu.department || 'Leadership & Administration',
      designation:
        pu.designation ||
        (pu.isOwner
          ? 'Studio Owner & Administrator'
          : pu.role === 'admin'
          ? 'Portal Administrator'
          : 'Studio Member'),
      reportingManagerId: '',
      reportingManagerName: 'Board of Directors',
      workLocation: 'Mumbai Studio HQ',
      employmentType: 'Full-Time',
      status: pu.isActive ? 'Active' : 'Separated',
      dateOfJoining: '2024-01-01',
      dob: '',
      gender: 'Prefer not to say',
      shiftId: 'shift-general',
      shiftName: 'Studio General Shift',
      avatarColor: pu.role === 'admin' ? '#ff5121' : '#055dff',
      avatarUrl: pu.avatar || '',
      bankDetails: { bankName: '—', accountNumber: '', ifsc: '', pan: '', uan: '' },
      salaryStructure: {
        annualCtc: 0,
        basicMonthly: 0,
        hraMonthly: 0,
        specialAllowance: 0,
        pfDeduction: 0,
        professionalTax: 0,
        tdsMonthly: 0,
      },
      leaveBalances: { casual: 12, sick: 10, earned: 15, compOff: 0 },
      onboardingChecklist: [],
      documents: [],
      separation: { clearanceStatus: 'None' },
      portalRole: pu.role,
      portalActive: pu.isActive,
      isOwner: Boolean(pu.isOwner),
      passwordSet: Boolean(pu.passwordSet),
    });
  }

  return merged;
};

// =========================================================================
// 1. OVERVIEW SNAPSHOT
// =========================================================================
export const getHrOverview = async (req, res) => {
  try {
    const [
      employees,
      attendance,
      shifts,
      leaves,
      leavePolicies,
      holidays,
      payrollRuns,
      expenses,
      goals,
      appraisals,
      jobs,
      candidates,
      assets,
      tickets,
      announcements,
      meetings,
      policies,
      feedImages,
      badges,
    ] = await Promise.all([
      listCollection(HrEmployee, 'employees', { employeeCode: 1 }),
      listCollection(HrAttendance, 'attendance', { date: -1 }),
      listCollection(HrShift, 'shifts', { name: 1 }),
      listCollection(HrLeaveRequest, 'leaves', { createdAt: -1 }),
      listCollection(HrLeavePolicy, 'leavePolicies', { name: 1 }),
      listCollection(HrHoliday, 'holidays', { date: 1 }),
      listCollection(HrPayrollRun, 'payrollRuns', { year: -1, month: -1 }),
      listCollection(HrExpenseClaim, 'expenses', { createdAt: -1 }),
      listCollection(HrGoal, 'goals', { createdAt: -1 }),
      listCollection(HrAppraisal, 'appraisals', { createdAt: -1 }),
      listCollection(HrJobRequisition, 'jobs', { createdAt: -1 }),
      listCollection(HrCandidate, 'candidates', { createdAt: -1 }),
      listCollection(HrAsset, 'assets', { assetTag: 1 }),
      listCollection(HrTicket, 'tickets', { createdAt: -1 }),
      listCollection(HrAnnouncement, 'announcements', { pinned: -1, createdAt: -1 }),
      listCollection(HrMeeting, 'meetings', { date: 1 }),
      listCollection(HrPolicy, 'policies', { title: 1 }),
      listCollection(HrFeedImage, 'feedImages', { createdAt: -1 }),
      listCollection(HrBadge, 'badges', { createdAt: -1 }),
    ]);

    const enrichedEmployees = await mergeDirectoryWithPortalUsers(employees);

    const enrichedAnnouncements = (announcements || []).map((ann) => {
      const prof = ann.authorEmail ? getUserProfileInfo(ann.authorEmail) : null;
      return {
        ...ann,
        authorAvatar: prof?.avatar || ann.authorAvatar || '',
      };
    });

    const snapshot = {
      employees: enrichedEmployees,
      attendance,
      shifts,
      leaves,
      leavePolicies,
      holidays,
      payrollRuns,
      expenses,
      goals,
      appraisals,
      jobs,
      candidates,
      assets,
      tickets,
      announcements: enrichedAnnouncements,
      meetings,
      policies,
      feedImages: feedImages && feedImages.length > 0 ? feedImages : (memoryHr.feedImages || []),
      badges: Array.isArray(badges) && badges.length > 0 ? badges : (memoryHr.badges || INITIAL_HR_DATA.badges || []),
    };

    return res.json({
      success: true,
      data: scopeHrSnapshotForRole(snapshot, req.user),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// =========================================================================
// 2. WORKFORCE / EMPLOYEE MANAGEMENT
// =========================================================================
export const getEmployees = async (req, res) => {
  const employees = await listCollection(HrEmployee, 'employees', { employeeCode: 1 });
  const enriched = await mergeDirectoryWithPortalUsers(employees);
  const data = isPortalAdmin(req.user)
    ? enriched
    : enriched.map((e) => sanitizeEmployeeForMember(e, (req.user?.email || '').toLowerCase().trim()));
  res.json({ success: true, data });
};

export const createEmployee = async (req, res) => {
  try {
    const body = req.body || {};
    const firstName = (body.firstName || 'New').trim();
    const lastName = (body.lastName || '').trim();
    const fullName = body.fullName || `${firstName} ${lastName}`.trim();
    const cleanEmail = (body.email || `${firstName.toLowerCase()}.${Date.now()}@cinecraftmedia.com`)
      .toLowerCase()
      .trim();
    const empId = `emp-${Date.now()}`;
    const currentEmps = await listCollection(HrEmployee, 'employees');
    const employeeCode = body.employeeCode || getNextEmployeeCode(currentEmps);
    const salaryStructure = body.salaryStructure?.basicMonthly
      ? body.salaryStructure
      : buildSalaryFromCtc(body.annualCtc || body.salaryStructure?.annualCtc || 1200000);

    const newEmployee = {
      id: empId,
      employeeCode,
      firstName,
      lastName,
      fullName,
      email: cleanEmail,
      phone: body.phone || '+91 98000 00000',
      department: body.department || 'Production',
      designation: body.designation || 'Associate Specialist',
      reportingManagerId: body.reportingManagerId || 'emp-101',
      reportingManagerName: body.reportingManagerName || 'Aarav Mehta',
      workLocation: body.workLocation || 'Mumbai Studio HQ',
      employmentType: body.employmentType || 'Full-Time',
      status: body.status || 'Probation',
      dateOfJoining: body.dateOfJoining || new Date().toISOString().split('T')[0],
      dob: body.dob || '1996-05-15',
      gender: body.gender || 'Prefer not to say',
      shiftId: body.shiftId || 'shift-general',
      shiftName: body.shiftName || 'Studio General Shift',
      avatarColor: body.avatarColor || '#ff5121',
      bankDetails: body.bankDetails || {
        bankName: 'HDFC Bank',
        accountNumber: '',
        ifsc: '',
        pan: '',
        uan: '',
      },
      salaryStructure,
      leaveBalances: body.leaveBalances || { casual: 12, sick: 10, earned: 15, compOff: 0 },
      onboardingChecklist: [
        { id: 'ob-1', label: 'Signed Employment Contract & NDA', completed: true },
        { id: 'ob-2', label: 'PAN, Aadhaar & Bank KYC Verification', completed: false },
        { id: 'ob-3', label: 'Studio Access Card & Biometric Setup', completed: false },
        { id: 'ob-4', label: 'IT Workstation / Production Gear Issued', completed: false },
      ],
      documents: [
        {
          id: `doc-${Date.now()}`,
          name: 'Offer Letter Generated',
          docType: 'PDF',
          status: 'Verified',
          uploadedAt: new Date().toISOString().split('T')[0],
        },
      ],
      separation: { clearanceStatus: 'None' },
    };

    if (getIsMongoConnected()) {
      try {
        await HrEmployee.create(newEmployee);
      } catch (dbErr) {
        console.warn('[HRMS DB Create Employee]', dbErr.message);
      }
    }
    const idx = memoryHr.employees.findIndex(
      (e) => String(e.email || '').toLowerCase().trim() === cleanEmail
    );
    if (idx !== -1) {
      memoryHr.employees[idx] = { ...memoryHr.employees[idx], ...newEmployee, id: memoryHr.employees[idx].id };
    } else {
      memoryHr.employees.push(newEmployee);
    }

    // Grant portal login access immediately for registered employee email (Google OAuth + Email login)
    const portalRole = body.portalRole === 'admin' ? 'admin' : 'member';
    const portalUser = await createOrUpdatePortalUserAsync({
      email: newEmployee.email,
      name: newEmployee.fullName,
      role: portalRole,
      isActive: newEmployee.status !== 'Separated',
      password: body.portalPassword ? String(body.portalPassword) : undefined,
    }).catch(() => null);

    return res.status(201).json({
      success: true,
      data: {
        ...newEmployee,
        portalRole: portalUser?.role || portalRole,
        portalActive: portalUser ? portalUser.isActive : newEmployee.status !== 'Separated',
        isOwner: Boolean(portalUser?.isOwner),
        passwordSet: Boolean(portalUser?.passwordSet),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body || {};
    if (updates.firstName || updates.lastName) {
      updates.fullName = `${updates.firstName || ''} ${updates.lastName || ''}`.trim();
    }
    if (updates.annualCtc) {
      updates.salaryStructure = buildSalaryFromCtc(updates.annualCtc);
    }

    let updated = null;
    if (getIsMongoConnected()) {
      try {
        updated = await HrEmployee.findOneAndUpdate(idFilter(id), { $set: updates }, { new: true }).lean();
      } catch (dbErr) {
        console.warn('[HRMS DB Update Employee]', dbErr.message);
      }
    }

    const idx = memoryHr.employees.findIndex((e) => e.id === id || e._id === id);
    if (idx !== -1) {
      memoryHr.employees[idx] = { ...memoryHr.employees[idx], ...updates };
      if (!updated) updated = memoryHr.employees[idx];
    }

    return res.json({ success: true, data: updated || { id, ...updates } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateEmployeeLifecycle = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, payload = {} } = req.body || {};

    let emp = memoryHr.employees.find((e) => e.id === id || e._id === id);
    if (getIsMongoConnected()) {
      const dbEmp = await HrEmployee.findOne(idFilter(id)).lean();
      if (dbEmp) emp = dbEmp;
    }

    if (!emp) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    let patch = {};
    if (action === 'confirm_probation') {
      patch = { status: 'Active' };
    } else if (action === 'promote') {
      const newCtc = payload.annualCtc || emp.salaryStructure?.annualCtc || 1200000;
      patch = {
        designation: payload.designation || emp.designation,
        department: payload.department || emp.department,
        salaryStructure: buildSalaryFromCtc(newCtc),
      };
    } else if (action === 'initiate_separation') {
      patch = {
        status: 'Notice Period',
        separation: {
          reason: payload.reason || 'Voluntary Resignation',
          resignationDate: payload.resignationDate || new Date().toISOString().split('T')[0],
          lastWorkingDay: payload.lastWorkingDay || '',
          clearanceStatus: 'In Progress',
        },
      };
    } else if (action === 'complete_separation') {
      patch = {
        status: 'Separated',
        separation: {
          ...(emp.separation || {}),
          clearanceStatus: 'Cleared',
        },
      };
    } else if (action === 'toggle_checklist' && payload.itemId) {
      const updatedList = (emp.onboardingChecklist || []).map((item) =>
        item.id === payload.itemId ? { ...item, completed: !item.completed } : item
      );
      patch = { onboardingChecklist: updatedList };
    }

    if (getIsMongoConnected()) {
      await HrEmployee.findOneAndUpdate(idFilter(id), { $set: patch }, { new: true }).catch(() => {});
    }
    const idx = memoryHr.employees.findIndex((e) => e.id === id || e._id === id);
    if (idx !== -1) {
      memoryHr.employees[idx] = { ...memoryHr.employees[idx], ...patch };
    }

    if (action === 'complete_separation' && emp?.email) {
      await updatePortalUserRoleAsync({ email: emp.email, isActive: false }).catch(() => {});
    }

    return res.json({ success: true, data: { ...emp, ...patch } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const removeEmployeeByEmailLocal = (email) => {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail) return;
  memoryHr.employees = memoryHr.employees.filter(
    (e) => String(e?.email || '').toLowerCase().trim() !== cleanEmail
  );
};

export const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    let emp = memoryHr.employees.find((e) => e.id === id || e._id === id);
    if (!emp && getIsMongoConnected()) {
      emp = await HrEmployee.findOne(idFilter(id)).lean().catch(() => null);
    }

    let targetEmail = emp?.email || '';
    if (!targetEmail && String(id).startsWith('emp-portal-')) {
      const portalUsers = await listPortalUsersAsync().catch(() => []);
      const matchPu = portalUsers.find(
        (pu) => `emp-portal-${String(pu.email || '').toLowerCase().replace(/[^a-z0-9]/g, '-')}` === id
      );
      if (matchPu) targetEmail = matchPu.email;
    }

    if (targetEmail) {
      await deletePortalUserAsync({ email: targetEmail, actorEmail: req.user?.email });
      removeEmployeeByEmailLocal(targetEmail);
    }

    if (getIsMongoConnected()) {
      await HrEmployee.findOneAndDelete(idFilter(id)).catch(() => {});
    }
    memoryHr.employees = memoryHr.employees.filter((e) => e.id !== id && e._id !== id);
    return res.json({ success: true, deletedId: id, email: targetEmail || undefined });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// =========================================================================
// 3. ATTENDANCE & SHIFTS
// =========================================================================
export const getAttendance = async (req, res) => {
  const rows = await listCollection(HrAttendance, 'attendance', { date: -1 });
  res.json({ success: true, data: rows });
};

export const markOrClockAttendance = async (req, res) => {
  try {
    const { employeeId, employeeName, employeeCode, department, date, status, clockIn, clockOut, location, shiftName } =
      req.body || {};
    const targetDate = date || new Date().toISOString().split('T')[0];
    const attId = `att-${employeeId}-${targetDate}`;

    let workHours = 0;
    if (clockIn && clockOut) {
      workHours = 8.5;
    } else if (clockIn) {
      workHours = 1.0;
    }

    const record = {
      id: attId,
      employeeId,
      employeeName: employeeName || 'Employee',
      employeeCode: employeeCode || '',
      department: department || '',
      date: targetDate,
      clockIn: clockIn || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      clockOut: clockOut || '',
      workHours,
      status: status || 'Present',
      location: location || 'Web Check-In',
      shiftName: shiftName || 'Studio General Shift',
    };

    if (getIsMongoConnected()) {
      try {
        await HrAttendance.findOneAndUpdate(
          { employeeId, date: targetDate },
          { $set: record },
          { upsert: true, new: true }
        );
      } catch (dbErr) {
        console.warn('[HRMS DB Attendance]', dbErr.message);
      }
    }

    const idx = memoryHr.attendance.findIndex((a) => a.employeeId === employeeId && a.date === targetDate);
    if (idx !== -1) {
      memoryHr.attendance[idx] = { ...memoryHr.attendance[idx], ...record };
    } else {
      memoryHr.attendance.unshift(record);
    }

    return res.json({ success: true, data: record });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const handleRegularizationDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const { decision } = req.body || {}; // 'Approved' | 'Rejected'

    let rec = memoryHr.attendance.find((a) => a.id === id || a._id === id);
    if (getIsMongoConnected()) {
      const dbRec = await HrAttendance.findOne(idFilter(id)).lean();
      if (dbRec) rec = dbRec;
    }
    if (!rec) return res.status(404).json({ success: false, message: 'Attendance record not found' });

    const patch =
      decision === 'Approved'
        ? {
            status: 'Regularized',
            clockIn: rec.regularizationRequest?.requestedClockIn || '09:30 AM',
            clockOut: rec.regularizationRequest?.requestedClockOut || '06:30 PM',
            workHours: 9.0,
            'regularizationRequest.status': 'Approved',
          }
        : {
            'regularizationRequest.status': 'Rejected',
          };

    if (getIsMongoConnected()) {
      await HrAttendance.findOneAndUpdate(idFilter(id), { $set: patch }).catch(() => {});
    }

    const idx = memoryHr.attendance.findIndex((a) => a.id === id || a._id === id);
    if (idx !== -1) {
      memoryHr.attendance[idx] = {
        ...memoryHr.attendance[idx],
        ...(decision === 'Approved'
          ? {
              status: 'Regularized',
              clockIn: rec.regularizationRequest?.requestedClockIn || '09:30 AM',
              clockOut: rec.regularizationRequest?.requestedClockOut || '06:30 PM',
              workHours: 9.0,
            }
          : {}),
        regularizationRequest: {
          ...(memoryHr.attendance[idx].regularizationRequest || {}),
          status: decision,
        },
      };
    }

    return res.json({ success: true, decision });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createShift = async (req, res) => {
  try {
    const body = req.body || {};
    const newShift = {
      id: `shift-${Date.now()}`,
      name: body.name || 'Custom Studio Shift',
      code: (body.code || 'CSS').toUpperCase(),
      startTime: body.startTime || '10:00',
      endTime: body.endTime || '19:00',
      graceMinutes: Number(body.graceMinutes) || 15,
      minHours: Number(body.minHours) || 8.5,
      weekOffs: body.weekOffs || ['Sunday'],
      isNightShift: Boolean(body.isNightShift),
    };
    if (getIsMongoConnected()) {
      await HrShift.create(newShift).catch(() => {});
    }
    memoryHr.shifts.push(newShift);
    return res.status(201).json({ success: true, data: newShift });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// =========================================================================
// 4. LEAVE & HOLIDAY MANAGEMENT
// =========================================================================
export const createLeaveRequest = async (req, res) => {
  try {
    const body = req.body || {};
    const newLeave = {
      id: `lv-${Date.now()}`,
      employeeId: body.employeeId,
      employeeName: body.employeeName,
      employeeCode: body.employeeCode || '',
      department: body.department || '',
      leaveType: body.leaveType || 'Casual Leave',
      fromDate: body.fromDate,
      toDate: body.toDate || body.fromDate,
      days: Number(body.days) || 1,
      isHalfDay: Boolean(body.isHalfDay),
      reason: body.reason || 'Personal leave',
      status: body.status || 'Pending',
      appliedOn: new Date().toISOString().split('T')[0],
      reviewedBy: '',
      reviewerRemark: '',
    };

    if (getIsMongoConnected()) {
      await HrLeaveRequest.create(newLeave).catch(() => {});
    }
    memoryHr.leaves.unshift(newLeave);
    return res.status(201).json({ success: true, data: newLeave });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateLeaveStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewerRemark = '', reviewedBy = 'HR Admin' } = req.body || {};

    let leave = memoryHr.leaves.find((l) => l.id === id || l._id === id);
    if (getIsMongoConnected()) {
      const dbL = await HrLeaveRequest.findOne(idFilter(id)).lean();
      if (dbL) leave = dbL;
    }
    if (!leave) return res.status(404).json({ success: false, message: 'Leave request not found' });

    if (getIsMongoConnected()) {
      await HrLeaveRequest.findOneAndUpdate(idFilter(id), {
        $set: { status, reviewerRemark, reviewedBy },
      }).catch(() => {});
    }

    const lIdx = memoryHr.leaves.findIndex((l) => l.id === id || l._id === id);
    if (lIdx !== -1) {
      memoryHr.leaves[lIdx] = { ...memoryHr.leaves[lIdx], status, reviewerRemark, reviewedBy };
    }

    // Deduct leave balance if newly approved
    if (status === 'Approved' && leave.status !== 'Approved') {
      const keyMap = {
        'Casual Leave': 'casual',
        'Sick Leave': 'sick',
        'Earned Leave': 'earned',
        'Comp-Off': 'compOff',
      };
      const balKey = keyMap[leave.leaveType];
      if (balKey) {
        const empIdx = memoryHr.employees.findIndex((e) => e.id === leave.employeeId);
        if (empIdx !== -1 && memoryHr.employees[empIdx].leaveBalances) {
          memoryHr.employees[empIdx].leaveBalances[balKey] = Math.max(
            0,
            (memoryHr.employees[empIdx].leaveBalances[balKey] || 0) - (leave.days || 1)
          );
          if (getIsMongoConnected()) {
            await HrEmployee.findOneAndUpdate(idFilter(leave.employeeId), {
              $set: { leaveBalances: memoryHr.employees[empIdx].leaveBalances },
            }).catch(() => {});
          }
        }
      }
    }

    return res.json({ success: true, data: { ...leave, status, reviewerRemark, reviewedBy } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createHoliday = async (req, res) => {
  try {
    const body = req.body || {};
    const newHol = {
      id: `hol-${Date.now()}`,
      name: body.name,
      date: body.date,
      type: body.type || 'Studio Holiday',
      locations: body.locations || 'All Locations',
      description: body.description || '',
    };
    if (getIsMongoConnected()) {
      await HrHoliday.create(newHol).catch(() => {});
    }
    memoryHr.holidays.push(newHol);
    return res.status(201).json({ success: true, data: newHol });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteHoliday = async (req, res) => {
  const { id } = req.params;
  if (getIsMongoConnected()) {
    await HrHoliday.findOneAndDelete(idFilter(id)).catch(() => {});
  }
  memoryHr.holidays = memoryHr.holidays.filter((h) => h.id !== id && h._id !== id);
  res.json({ success: true, deletedId: id });
};

// =========================================================================
// 5. PAYROLL & EXPENSES
// =========================================================================
export const runMonthlyPayroll = async (req, res) => {
  try {
    const { month = new Date().getMonth() + 1, year = new Date().getFullYear(), bonusMap = {} } = req.body || {};
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const label = `${monthNames[Number(month) - 1] || 'Current'} ${year}`;

    const employees = await listCollection(HrEmployee, 'employees');
    const expenses = await listCollection(HrExpenseClaim, 'expenses');
    const attendance = await listCollection(HrAttendance, 'attendance');

    const activeEmps = employees.filter((e) => e.status !== 'Separated');
    let totalGross = 0;
    let totalDeductions = 0;
    let totalNetPay = 0;

    const entries = activeEmps.map((emp) => {
      const s = emp.salaryStructure || buildSalaryFromCtc(1200000);
      const empAbsences = attendance.filter((a) => a.employeeId === emp.id && a.status === 'Absent').length;
      const lopDays = empAbsences;
      const payableDays = Math.max(0, 30 - lopDays);
      const dailyRate = Math.round((s.basicMonthly + s.hraMonthly + s.specialAllowance) / 30);
      const lopDeduction = lopDays * dailyRate;

      const empBonus = Number(bonusMap[emp.id]) || 0;
      const reimbursement = expenses
        .filter((x) => x.employeeId === emp.id && x.status === 'Approved')
        .reduce((acc, x) => acc + (x.amount || 0), 0);

      const grossEarnings = s.basicMonthly + s.hraMonthly + s.specialAllowance + empBonus + reimbursement;
      const empDed = (s.pfDeduction || 1800) + (s.professionalTax || 200) + (s.tdsMonthly || 0) + lopDeduction;
      const netPay = Math.max(0, grossEarnings - empDed);

      totalGross += grossEarnings;
      totalDeductions += empDed;
      totalNetPay += netPay;

      return {
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        employeeName: emp.fullName,
        department: emp.department,
        designation: emp.designation,
        payableDays,
        lopDays,
        basic: s.basicMonthly,
        hra: s.hraMonthly,
        specialAllowance: s.specialAllowance,
        bonus: empBonus,
        reimbursement,
        grossEarnings,
        pf: s.pfDeduction || 1800,
        pt: s.professionalTax || 200,
        tds: s.tdsMonthly || 0,
        lopDeduction,
        totalDeductions: empDed,
        netPay,
        bankAccount: emp.bankDetails?.accountNumber ? `${emp.bankDetails.bankName} •••• ${emp.bankDetails.accountNumber.slice(-4)}` : 'Bank Transfer',
        pan: emp.bankDetails?.pan || 'PENDING',
        status: 'Processed',
      };
    });

    const runId = `pay-${year}-${String(month).padStart(2, '0')}-${Date.now()}`;
    const newRun = {
      id: runId,
      month: Number(month),
      year: Number(year),
      label,
      status: 'Processed',
      processedAt: new Date().toISOString(),
      totalGross,
      totalDeductions,
      totalNetPay,
      employeeCount: entries.length,
      entries,
    };

    if (getIsMongoConnected()) {
      await HrPayrollRun.create(newRun).catch(() => {});
    }
    memoryHr.payrollRuns.unshift(newRun);

    return res.status(201).json({ success: true, data: newRun });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePayrollStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (getIsMongoConnected()) {
    await HrPayrollRun.findOneAndUpdate(idFilter(id), { $set: { status } }).catch(() => {});
  }
  const idx = memoryHr.payrollRuns.findIndex((p) => p.id === id || p._id === id);
  if (idx !== -1) {
    memoryHr.payrollRuns[idx].status = status;
    if (status === 'Paid') {
      memoryHr.payrollRuns[idx].entries = memoryHr.payrollRuns[idx].entries.map((e) => ({ ...e, status: 'Paid' }));
    }
  }
  res.json({ success: true, status });
};

export const createExpenseClaim = async (req, res) => {
  const body = req.body || {};
  const newExp = {
    id: `exp-${Date.now()}`,
    employeeId: body.employeeId,
    employeeName: body.employeeName,
    department: body.department || '',
    title: body.title,
    category: body.category || 'Travel & Shoot',
    amount: Number(body.amount) || 0,
    currency: 'INR',
    expenseDate: body.expenseDate || new Date().toISOString().split('T')[0],
    receiptRef: body.receiptRef || `REC-${Math.floor(1000 + Math.random() * 9000)}`,
    description: body.description || '',
    status: 'Pending',
    reviewerNote: '',
  };
  if (getIsMongoConnected()) {
    await HrExpenseClaim.create(newExp).catch(() => {});
  }
  memoryHr.expenses.unshift(newExp);
  res.status(201).json({ success: true, data: newExp });
};

export const updateExpenseStatus = async (req, res) => {
  const { id } = req.params;
  const { status, reviewerNote = '' } = req.body || {};
  if (getIsMongoConnected()) {
    await HrExpenseClaim.findOneAndUpdate(idFilter(id), { $set: { status, reviewerNote } }).catch(() => {});
  }
  const idx = memoryHr.expenses.findIndex((e) => e.id === id || e._id === id);
  if (idx !== -1) {
    memoryHr.expenses[idx].status = status;
    memoryHr.expenses[idx].reviewerNote = reviewerNote;
  }
  res.json({ success: true, status });
};

// =========================================================================
// 6. PERFORMANCE (OKRs & APPRAISALS) & RECRUITMENT (ATS)
// =========================================================================
export const createGoal = async (req, res) => {
  const body = req.body || {};
  const newGoal = {
    id: `goal-${Date.now()}`,
    employeeId: body.employeeId,
    employeeName: body.employeeName,
    department: body.department || '',
    title: body.title,
    category: body.category || 'OKR',
    targetMetric: body.targetMetric || '100% Target',
    weightage: Number(body.weightage) || 25,
    progress: Number(body.progress) || 0,
    dueDate: body.dueDate || '2026-12-31',
    status: body.status || 'On Track',
    cycle: body.cycle || 'Q4 2026',
  };
  if (getIsMongoConnected()) {
    await HrGoal.create(newGoal).catch(() => {});
  }
  memoryHr.goals.unshift(newGoal);
  res.status(201).json({ success: true, data: newGoal });
};

export const updateGoal = async (req, res) => {
  const { id } = req.params;
  const updates = req.body || {};
  if (Number(updates.progress) >= 100) {
    updates.status = 'Completed';
  }
  if (getIsMongoConnected()) {
    await HrGoal.findOneAndUpdate(idFilter(id), { $set: updates }).catch(() => {});
  }
  const idx = memoryHr.goals.findIndex((g) => g.id === id || g._id === id);
  if (idx !== -1) {
    memoryHr.goals[idx] = { ...memoryHr.goals[idx], ...updates };
  }
  res.json({ success: true, data: updates });
};

export const updateAppraisal = async (req, res) => {
  const { id } = req.params;
  const updates = req.body || {};
  if (getIsMongoConnected()) {
    await HrAppraisal.findOneAndUpdate(idFilter(id), { $set: updates }).catch(() => {});
  }
  const idx = memoryHr.appraisals.findIndex((a) => a.id === id || a._id === id);
  if (idx !== -1) {
    memoryHr.appraisals[idx] = { ...memoryHr.appraisals[idx], ...updates };
  }
  res.json({ success: true, data: updates });
};

export const createJobRequisition = async (req, res) => {
  const body = req.body || {};
  const newJob = {
    id: `job-${Date.now()}`,
    jobCode: `REQ-CCM-${Math.floor(100 + Math.random() * 900)}`,
    title: body.title,
    department: body.department || 'Production',
    location: body.location || 'Mumbai Studio HQ',
    employmentType: body.employmentType || 'Full-Time',
    openings: Number(body.openings) || 1,
    salaryRange: body.salaryRange || '₹10L - ₹16L PA',
    priority: body.priority || 'High',
    hiringManager: body.hiringManager || 'Aarav Mehta',
    status: 'Open',
  };
  if (getIsMongoConnected()) {
    await HrJobRequisition.create(newJob).catch(() => {});
  }
  memoryHr.jobs.unshift(newJob);
  res.status(201).json({ success: true, data: newJob });
};

export const createCandidate = async (req, res) => {
  const body = req.body || {};
  const newCand = {
    id: `cand-${Date.now()}`,
    jobId: body.jobId,
    jobTitle: body.jobTitle,
    name: body.name,
    email: body.email,
    phone: body.phone || '',
    experienceYears: Number(body.experienceYears) || 2,
    currentCompany: body.currentCompany || '',
    expectedCtc: Number(body.expectedCtc) || 1200000,
    noticePeriodDays: Number(body.noticePeriodDays) || 30,
    portfolioUrl: body.portfolioUrl || '',
    stage: body.stage || 'Applied',
    rating: Number(body.rating) || 4,
    interviewer: body.interviewer || 'HR Panel',
    interviewDate: body.interviewDate || '',
    notes: body.notes || '',
    appliedAt: new Date().toISOString().split('T')[0],
  };
  if (getIsMongoConnected()) {
    await HrCandidate.create(newCand).catch(() => {});
  }
  memoryHr.candidates.unshift(newCand);
  res.status(201).json({ success: true, data: newCand });
};

export const updateCandidateStage = async (req, res) => {
  const { id } = req.params;
  const updates = req.body || {};
  if (getIsMongoConnected()) {
    await HrCandidate.findOneAndUpdate(idFilter(id), { $set: updates }).catch(() => {});
  }
  const idx = memoryHr.candidates.findIndex((c) => c.id === id || c._id === id);
  if (idx !== -1) {
    memoryHr.candidates[idx] = { ...memoryHr.candidates[idx], ...updates };
  }
  res.json({ success: true, data: updates });
};

export const convertCandidateToEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const cand = memoryHr.candidates.find((c) => c.id === id || c._id === id);
    if (!cand) return res.status(404).json({ success: false, message: 'Candidate not found' });

    const parts = cand.name.trim().split(' ');
    const firstName = parts[0] || 'New';
    const lastName = parts.slice(1).join(' ');
    const job = memoryHr.jobs.find((j) => j.id === cand.jobId);

    req.body = {
      firstName,
      lastName,
      fullName: cand.name,
      email: cand.email,
      phone: cand.phone,
      department: job?.department || 'Production',
      designation: cand.jobTitle,
      workLocation: job?.location || 'Mumbai Studio HQ',
      employmentType: job?.employmentType || 'Full-Time',
      status: 'Probation',
      annualCtc: cand.expectedCtc || 1200000,
    };

    // Mark candidate Hired
    cand.stage = 'Hired';
    if (getIsMongoConnected()) {
      await HrCandidate.findOneAndUpdate(idFilter(id), { $set: { stage: 'Hired' } }).catch(() => {});
    }

    return createEmployee(req, res);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// =========================================================================
// 7. ASSETS, HELPDESK, POLICIES, ENGAGEMENT & MEETINGS
// =========================================================================
export const createAsset = async (req, res) => {
  const body = req.body || {};
  const newAsset = {
    id: `ast-${Date.now()}`,
    assetTag: body.assetTag || `CCM-AST-${Math.floor(100 + Math.random() * 900)}`,
    name: body.name,
    category: body.category || 'Laptop',
    serialNumber: body.serialNumber || '',
    purchaseDate: body.purchaseDate || new Date().toISOString().split('T')[0],
    value: Number(body.value) || 0,
    assignedToId: body.assignedToId || '',
    assignedToName: body.assignedToName || '',
    department: body.department || 'IT Inventory',
    condition: body.condition || 'New',
    status: body.assignedToId ? 'Assigned' : 'Available',
  };
  if (getIsMongoConnected()) {
    await HrAsset.create(newAsset).catch(() => {});
  }
  memoryHr.assets.unshift(newAsset);
  res.status(201).json({ success: true, data: newAsset });
};

export const assignOrReturnAsset = async (req, res) => {
  const { id } = req.params;
  const { assignedToId = '', assignedToName = '', status, condition } = req.body || {};
  const nextStatus = status || (assignedToId ? 'Assigned' : 'Available');
  const patch = { assignedToId, assignedToName, status: nextStatus, ...(condition ? { condition } : {}) };

  if (getIsMongoConnected()) {
    await HrAsset.findOneAndUpdate(idFilter(id), { $set: patch }).catch(() => {});
  }
  const idx = memoryHr.assets.findIndex((a) => a.id === id || a._id === id);
  if (idx !== -1) {
    memoryHr.assets[idx] = { ...memoryHr.assets[idx], ...patch };
  }
  res.json({ success: true, data: patch });
};

export const createTicket = async (req, res) => {
  const body = req.body || {};
  const newTicket = {
    id: `tkt-${Date.now()}`,
    ticketNumber: `HD-2026-${Math.floor(200 + Math.random() * 800)}`,
    employeeId: body.employeeId || 'emp-101',
    employeeName: body.employeeName || 'Team Member',
    department: body.department || 'Production',
    category: body.category || 'IT & Hardware',
    subject: body.subject,
    description: body.description || '',
    priority: body.priority || 'Medium',
    status: 'Open',
    assignedTo: body.assignedTo || 'HR & IT Desk',
    resolutionNote: '',
  };
  if (getIsMongoConnected()) {
    await HrTicket.create(newTicket).catch(() => {});
  }
  memoryHr.tickets.unshift(newTicket);
  res.status(201).json({ success: true, data: newTicket });
};

export const updateTicket = async (req, res) => {
  const { id } = req.params;
  const updates = req.body || {};
  if (getIsMongoConnected()) {
    await HrTicket.findOneAndUpdate(idFilter(id), { $set: updates }).catch(() => {});
  }
  const idx = memoryHr.tickets.findIndex((t) => t.id === id || t._id === id);
  if (idx !== -1) {
    memoryHr.tickets[idx] = { ...memoryHr.tickets[idx], ...updates };
  }
  res.json({ success: true, data: updates });
};

export const createAnnouncement = async (req, res) => {
  const body = req.body || {};
  const authorEmail = (req.user?.email || body.authorEmail || '').toLowerCase().trim();
  const prof = authorEmail ? getUserProfileInfo(authorEmail) : null;
  const newAnn = {
    id: `ann-${Date.now()}`,
    type: body.type || 'announcement',
    title: body.title,
    content: body.content,
    authorName: body.authorName || prof?.name || req.user?.name || 'Team Member',
    authorEmail,
    authorAvatar: body.authorAvatar || prof?.avatar || '',
    authorRole: body.authorRole || (isPortalAdmin(req.user) ? 'Administration' : 'Studio Member'),
    targetEmployeeName: body.targetEmployeeName || '',
    badge: body.badge || (body.type === 'kudos' ? 'Team Kudos' : 'Announcement'),
    badgeImageUrl: body.badgeImageUrl || '',
    pinned: Boolean(body.pinned),
    likes: 1,
    likedBy: authorEmail ? [authorEmail] : [],
    comments: [],
    pollOptions: body.pollOptions || [],
    imageUrl: body.imageUrl || '',
    featured: Boolean(body.featured),
    createdAt: new Date().toISOString(),
  };
  if (getIsMongoConnected()) {
    await HrAnnouncement.create(newAnn).catch(() => {});
  }
  memoryHr.announcements.unshift(newAnn);
  notifyFeedPostUpdated(newAnn, authorEmail, 'feed_post_created');
  res.status(201).json({ success: true, data: newAnn });
};

const getOrCreateFeaturedPostRecord = async () => {
  let item = memoryHr.announcements.find((a) => a.id === 'featured');
  if (!item && getIsMongoConnected()) {
    item = await HrAnnouncement.findOne({ id: 'featured' }).lean().catch(() => null);
    if (item) {
      memoryHr.announcements.push(item);
    }
  }
  if (!item) {
    item = {
      id: 'featured',
      type: 'announcement',
      title: 'CineCraft Studio Ethos',
      content: 'Great production happens when craft, trust, and people move in the same frame.',
      authorName: 'Aarav Mehta',
      authorRole: 'Executive Creative Producer',
      targetEmployeeName: '',
      badge: 'Featured',
      pinned: false,
      likes: 90,
      likedBy: [],
      comments: [],
      pollOptions: [],
      featured: true,
    };
    memoryHr.announcements.push(item);
  }
  return item;
};

export const interactAnnouncement = async (req, res) => {
  const { id } = req.params;
  const { action, optionId, text } = req.body || {};
  const actorEmail = (req.user?.email || '').toLowerCase().trim();
  const actorProf = actorEmail ? getUserProfileInfo(actorEmail) : null;
  const actorName = actorProf?.name || req.user?.name || 'Team Member';
  const actorAvatar = actorProf?.avatar || req.user?.avatar || '';

  let item = memoryHr.announcements.find((a) => a.id === id || a._id === id);
  if (!item && getIsMongoConnected()) {
    item = await HrAnnouncement.findOne(idFilter(id)).lean().catch(() => null);
    if (item) {
      memoryHr.announcements.push(item);
    }
  }
  if (!item && id === 'featured') {
    item = await getOrCreateFeaturedPostRecord();
  }
  if (!item) return res.status(404).json({ success: false, message: 'Post not found' });

  if (!Array.isArray(item.likedBy)) item.likedBy = [];
  if (!Array.isArray(item.comments)) item.comments = [];

  if (action === 'like') {
    if (actorEmail) {
      if (!item.likedBy.includes(actorEmail)) {
        item.likedBy = [...item.likedBy, actorEmail];
        item.likes = (item.likes || 0) + 1;
      }
    } else {
      item.likes = (item.likes || 0) + 1;
    }
  } else if (action === 'unlike') {
    if (actorEmail) {
      if (item.likedBy.includes(actorEmail)) {
        item.likedBy = item.likedBy.filter((e) => e !== actorEmail);
        item.likes = Math.max(0, (item.likes || 0) - 1);
      }
    } else {
      item.likes = Math.max(0, (item.likes || 0) - 1);
    }
  } else if (action === 'comment') {
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      return res.status(400).json({ success: false, message: 'Comment text is required.' });
    }
    const newComment = {
      id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author: actorName,
      authorEmail: actorEmail,
      authorAvatar: actorAvatar,
      text: cleanText,
      createdAt: new Date().toISOString(),
    };
    item.comments = [...item.comments, newComment];
  } else if (action === 'vote' && optionId && Array.isArray(item.pollOptions)) {
    item.pollOptions = item.pollOptions.map((o) =>
      o.id === optionId ? { ...o, votes: (o.votes || 0) + 1 } : o
    );
  }

  // Keep memory cache in sync if item came from DB lean object
  const memIdx = memoryHr.announcements.findIndex((a) => a.id === item.id);
  if (memIdx !== -1) {
    memoryHr.announcements[memIdx] = item;
  }

  if (getIsMongoConnected()) {
    await HrAnnouncement.findOneAndUpdate(
      id === 'featured' ? { id: 'featured' } : idFilter(id),
      {
        $set: {
          likes: item.likes,
          likedBy: item.likedBy,
          comments: item.comments,
          pollOptions: item.pollOptions,
        },
        ...(id === 'featured'
          ? {
              $setOnInsert: {
                id: 'featured',
                type: 'announcement',
                title: item.title || 'CineCraft Studio Ethos',
                content: item.content || 'Great production happens when craft, trust, and people move in the same frame.',
                authorName: item.authorName || 'Aarav Mehta',
                authorRole: item.authorRole || 'Executive Creative Producer',
                featured: true,
              },
            }
          : {}),
      },
      { upsert: id === 'featured', new: true }
    ).catch(() => {});
  }

  notifyFeedPostUpdated(item, actorEmail, 'feed_post_updated');
  res.json({ success: true, data: item });
};

export const createMeeting = async (req, res) => {
  const body = req.body || {};
  const newMtg = {
    id: `mtg-${Date.now()}`,
    title: body.title,
    type: body.type || '1-on-1 Check-in',
    date: body.date || new Date().toISOString().split('T')[0],
    startTime: body.startTime || '11:00',
    endTime: body.endTime || '12:00',
    organizer: body.organizer || 'HR Admin',
    attendees: Array.isArray(body.attendees) ? body.attendees : [],
    locationOrLink: body.locationOrLink || 'Studio Boardroom A',
    agenda: body.agenda || '',
    status: 'Scheduled',
    notes: '',
  };
  if (getIsMongoConnected()) {
    await HrMeeting.create(newMtg).catch(() => {});
  }
  memoryHr.meetings.unshift(newMtg);
  res.status(201).json({ success: true, data: newMtg });
};

export const updateMeeting = async (req, res) => {
  const { id } = req.params;
  const updates = req.body || {};
  if (getIsMongoConnected()) {
    await HrMeeting.findOneAndUpdate(idFilter(id), { $set: updates }).catch(() => {});
  }
  const idx = memoryHr.meetings.findIndex((m) => m.id === id || m._id === id);
  if (idx !== -1) {
    memoryHr.meetings[idx] = { ...memoryHr.meetings[idx], ...updates };
  }
  res.json({ success: true, data: updates });
};

export const createPolicy = async (req, res) => {
  const body = req.body || {};
  const newPol = {
    id: `hrpol-${Date.now()}`,
    title: body.title,
    category: body.category || 'Code of Conduct',
    version: body.version || 'v1.0',
    effectiveDate: body.effectiveDate || new Date().toISOString().split('T')[0],
    summary: body.summary,
    acknowledgedCount: 1,
    totalEmployees: memoryHr.employees.length,
  };
  if (getIsMongoConnected()) {
    await HrPolicy.create(newPol).catch(() => {});
  }
  memoryHr.policies.unshift(newPol);
  res.status(201).json({ success: true, data: newPol });
};

// =========================================================================
// 7. FEED ILLUSTRATION GALLERY (ADMIN MANAGES, ALL CAN PICK IN FEED)
// =========================================================================
export const addFeedImage = async (req, res) => {
  try {
    const { title, url, category } = req.body || {};
    if (!url || !String(url).trim()) {
      return res.status(400).json({ success: false, message: 'Image URL is required.' });
    }
    const cleanUrl = String(url).trim();
    const newImg = {
      id: `fimg-${Date.now()}`,
      title: (title || 'Studio Feed Art').trim(),
      url: cleanUrl,
      category: category || 'Featured Art',
      addedBy: req.user?.email || 'admin',
      isDefault: false,
    };
    if (getIsMongoConnected()) {
      await HrFeedImage.create(newImg).catch(() => {});
    }
    if (!Array.isArray(memoryHr.feedImages)) memoryHr.feedImages = [];
    memoryHr.feedImages.unshift(newImg);
    return res.status(201).json({ success: true, data: newImg });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const uploadFeedImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded.' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    const rawName = (req.body?.title || req.file.originalname || 'Uploaded Art').replace(/\.[^.]+$/, '');
    const newImg = {
      id: `fimg-${Date.now()}`,
      title: rawName.trim(),
      url: fileUrl,
      category: req.body?.category || 'Uploaded Art',
      addedBy: req.user?.email || 'admin',
      isDefault: false,
    };
    if (getIsMongoConnected()) {
      await HrFeedImage.create(newImg).catch(() => {});
    }
    if (!Array.isArray(memoryHr.feedImages)) memoryHr.feedImages = [];
    memoryHr.feedImages.unshift(newImg);
    return res.status(201).json({ success: true, data: newImg });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteFeedImage = async (req, res) => {
  try {
    const { id } = req.params;
    if (getIsMongoConnected()) {
      await HrFeedImage.deleteOne(idFilter(id)).catch(() => {});
    }
    if (Array.isArray(memoryHr.feedImages)) {
      memoryHr.feedImages = memoryHr.feedImages.filter((img) => img.id !== id && img._id !== id);
    }
    return res.json({ success: true, message: 'Feed image removed.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// =========================================================================
// 8. RECOGNITION & ENDORSEMENT BADGES GALLERY (ADMIN UPLOADS, ALL MEMBERS USE)
// =========================================================================
export const addBadge = async (req, res) => {
  try {
    const { title, url } = req.body || {};
    if (!url || !String(url).trim()) {
      return res.status(400).json({ success: false, message: 'Badge image URL is required.' });
    }
    const newBadge = {
      id: `badge-${Date.now()}`,
      title: (title || 'Studio Badge').trim(),
      url: String(url).trim(),
      addedBy: req.user?.email || 'admin',
      isDefault: false,
    };
    if (getIsMongoConnected()) {
      await HrBadge.create(newBadge).catch(() => {});
    }
    if (!Array.isArray(memoryHr.badges)) memoryHr.badges = [];
    memoryHr.badges.unshift(newBadge);
    return res.status(201).json({ success: true, data: newBadge });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const uploadBadge = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No badge image file uploaded.' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    const rawName = (req.body?.title || req.file.originalname || 'Studio Badge').replace(/\.[^.]+$/, '');
    const newBadge = {
      id: `badge-${Date.now()}`,
      title: rawName.trim(),
      url: fileUrl,
      addedBy: req.user?.email || 'admin',
      isDefault: false,
    };
    if (getIsMongoConnected()) {
      await HrBadge.create(newBadge).catch(() => {});
    }
    if (!Array.isArray(memoryHr.badges)) memoryHr.badges = [];
    memoryHr.badges.unshift(newBadge);
    return res.status(201).json({ success: true, data: newBadge });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteBadge = async (req, res) => {
  try {
    const { id } = req.params;
    if (getIsMongoConnected()) {
      await HrBadge.deleteOne(idFilter(id)).catch(() => {});
    }
    if (Array.isArray(memoryHr.badges)) {
      memoryHr.badges = memoryHr.badges.filter((b) => b.id !== id && b._id !== id);
    }
    return res.json({ success: true, message: 'Badge removed.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
