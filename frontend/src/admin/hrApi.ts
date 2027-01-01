import { API_BASE, getStoredToken } from './api';
import { INITIAL_HR_SNAPSHOT } from './hrSeedData';
import type {
  HrmsStoreSnapshot,
  HrEmployee,
  HrAttendanceRecord,
  HrShift,
  HrLeaveRequest,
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
} from './hrTypes';

declare const __STATIC_BADGE_URLS__: string[];

const getStaticFolderBadges = (): HrBadge[] => {
  try {
    const urls = typeof __STATIC_BADGE_URLS__ !== 'undefined' && Array.isArray(__STATIC_BADGE_URLS__)
      ? __STATIC_BADGE_URLS__
      : ['/media/vectorImages/badges/CraftExcellence.png'];
    return urls.map((url, idx) => {
      const fileName = url.split('/').pop() || `Badge ${idx + 1}`;
      const cleanTitle = fileName
        .replace(/\.[^.]+$/, '')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .trim();
      return {
        id: `static-badge-${fileName.toLowerCase()}`,
        title: cleanTitle || 'Studio Badge',
        url,
        addedBy: 'Studio Assets',
        isDefault: true,
      };
    });
  } catch {
    return [
      {
        id: 'badge-craft-excellence',
        title: 'Craft Excellence',
        url: '/media/vectorImages/badges/CraftExcellence.png',
        addedBy: 'Admin',
        isDefault: true,
      },
    ];
  }
};

const mergeBadgeLists = (remoteBadges?: HrBadge[], fallbackBadges?: HrBadge[]): HrBadge[] => {
  const staticList = getStaticFolderBadges();
  const byUrl = new Map<string, HrBadge>();
  for (const b of staticList) {
    if (b?.url) byUrl.set(b.url, b);
  }
  for (const b of fallbackBadges || []) {
    if (b?.url && !byUrl.has(b.url)) byUrl.set(b.url, b);
  }
  for (const b of remoteBadges || []) {
    if (b?.url) byUrl.set(b.url, b);
  }
  return Array.from(byUrl.values());
};

const HR_LOCAL_KEY = 'ccm_hrone_enterprise_store_v1';

const loadLocalSnapshot = (): HrmsStoreSnapshot => {
  try {
    const raw = localStorage.getItem(HR_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.employees)) {
        return {
          ...INITIAL_HR_SNAPSHOT,
          ...parsed,
          feedImages:
            Array.isArray(parsed.feedImages) && parsed.feedImages.length > 0
              ? parsed.feedImages
              : INITIAL_HR_SNAPSHOT.feedImages,
          badges: mergeBadgeLists(parsed.badges, INITIAL_HR_SNAPSHOT.badges),
        };
      }
    }
  } catch {}
  const fresh = JSON.parse(JSON.stringify(INITIAL_HR_SNAPSHOT));
  fresh.badges = mergeBadgeLists(fresh.badges);
  return fresh;
};

let hrCache: HrmsStoreSnapshot = loadLocalSnapshot();

const saveLocalSnapshot = (snapshot: HrmsStoreSnapshot) => {
  hrCache = snapshot;
  try {
    localStorage.setItem(HR_LOCAL_KEY, JSON.stringify(snapshot));
  } catch {}
};

async function hrRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; data?: T }> {
  const token = getStoredToken();
  try {
    const res = await fetch(`${API_BASE}/admin/hr${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      credentials: 'include',
    });
    if (res.ok) {
      const json = await res.json();
      return { ok: true, data: json.data ?? json };
    }
  } catch {
    // Offline or Render redeploying: graceful persistent local fallback continues below
  }
  return { ok: false };
}

export const buildSalaryBreakdown = (annualCtc: number) => {
  const ctc = Number(annualCtc) || 1200000;
  const monthlyGross = Math.round(ctc / 12);
  const basicMonthly = Math.round(monthlyGross * 0.5);
  const hraMonthly = Math.round(monthlyGross * 0.25);
  const specialAllowance = Math.max(0, monthlyGross - basicMonthly - hraMonthly);
  const pfDeduction = 1800;
  const professionalTax = 200;
  const tdsMonthly =
    ctc > 1500000 ? Math.round(monthlyGross * 0.1) : ctc > 900000 ? Math.round(monthlyGross * 0.05) : 0;
  return { annualCtc: ctc, basicMonthly, hraMonthly, specialAllowance, pfDeduction, professionalTax, tdsMonthly };
};

export const hrApi = {
  async getOverview(): Promise<{ snapshot: HrmsStoreSnapshot; isLive: boolean }> {
    const res = await hrRequest<HrmsStoreSnapshot>('/overview');
    if (res.ok && res.data && Array.isArray(res.data.employees)) {
      const merged: HrmsStoreSnapshot = {
        ...INITIAL_HR_SNAPSHOT,
        ...res.data,
        feedImages:
          Array.isArray(res.data.feedImages) && res.data.feedImages.length > 0
            ? res.data.feedImages
            : hrCache.feedImages || INITIAL_HR_SNAPSHOT.feedImages,
        badges: mergeBadgeLists(res.data.badges, hrCache.badges || INITIAL_HR_SNAPSHOT.badges),
      };
      saveLocalSnapshot(merged);
      return { snapshot: merged, isLive: true };
    }
    return { snapshot: hrCache, isLive: false };
  },

  // Employees
  async createEmployee(
    payload: Partial<HrEmployee> & {
      annualCtc?: number;
      portalRole?: 'admin' | 'member';
      portalPassword?: string;
    }
  ): Promise<HrEmployee> {
    const res = await hrRequest<HrEmployee>('/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.ok && res.data) {
      const next = { ...hrCache, employees: [...hrCache.employees, res.data] };
      saveLocalSnapshot(next);
      return res.data;
    }

    const first = (payload.firstName || 'New').trim();
    const last = (payload.lastName || '').trim();
    const created: HrEmployee = {
      id: `emp-${Date.now()}`,
      employeeCode: payload.employeeCode || `CCM-${String(hrCache.employees.length + 1).padStart(3, '0')}`,
      firstName: first,
      lastName: last,
      fullName: payload.fullName || `${first} ${last}`.trim(),
      email: (payload.email || `${first.toLowerCase()}@cinecraftmedia.com`).toLowerCase(),
      phone: payload.phone || '+91 98000 00000',
      department: payload.department || 'Direction & Production',
      designation: payload.designation || 'Associate Specialist',
      reportingManagerId: payload.reportingManagerId || 'emp-101',
      reportingManagerName: payload.reportingManagerName || 'Aarav Mehta',
      workLocation: payload.workLocation || 'Mumbai Studio HQ',
      employmentType: payload.employmentType || 'Full-Time',
      status: payload.status || 'Probation',
      dateOfJoining: payload.dateOfJoining || new Date().toISOString().split('T')[0],
      dob: payload.dob || '1996-05-15',
      gender: payload.gender || 'Prefer not to say',
      shiftId: payload.shiftId || 'shift-general',
      shiftName: payload.shiftName || 'Studio General Shift',
      avatarColor: payload.avatarColor || '#ff5121',
      portalRole: payload.portalRole || 'member',
      portalActive: payload.status !== 'Separated',
      isOwner: false,
      passwordSet: Boolean(payload.portalPassword && payload.portalPassword.length >= 6),
      bankDetails: payload.bankDetails || {
        bankName: 'HDFC Bank',
        accountNumber: '',
        ifsc: '',
        pan: '',
        uan: '',
      },
      salaryStructure:
        payload.salaryStructure || buildSalaryBreakdown(payload.annualCtc || 1200000),
      leaveBalances: payload.leaveBalances || { casual: 12, sick: 10, earned: 15, compOff: 0 },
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
    saveLocalSnapshot({ ...hrCache, employees: [...hrCache.employees, created] });
    return created;
  },

  async updateEmployee(id: string, updates: Partial<HrEmployee> & { annualCtc?: number }): Promise<HrEmployee | null> {
    await hrRequest(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(updates) });
    const nextEmployees = hrCache.employees.map((e) => {
      if (e.id !== id) return e;
      const merged = { ...e, ...updates };
      if (updates.firstName || updates.lastName) {
        merged.fullName = `${merged.firstName} ${merged.lastName}`.trim();
      }
      if (updates.annualCtc) {
        merged.salaryStructure = buildSalaryBreakdown(updates.annualCtc);
      }
      return merged;
    });
    saveLocalSnapshot({ ...hrCache, employees: nextEmployees });
    return nextEmployees.find((e) => e.id === id) || null;
  },

  async lifecycleAction(id: string, action: string, payload: any = {}): Promise<HrEmployee | null> {
    await hrRequest(`/employees/${id}/lifecycle`, {
      method: 'PATCH',
      body: JSON.stringify({ action, payload }),
    });
    const nextEmployees = hrCache.employees.map((emp) => {
      if (emp.id !== id) return emp;
      if (action === 'confirm_probation') return { ...emp, status: 'Active' as const };
      if (action === 'promote') {
        return {
          ...emp,
          designation: payload.designation || emp.designation,
          department: payload.department || emp.department,
          salaryStructure: payload.annualCtc ? buildSalaryBreakdown(payload.annualCtc) : emp.salaryStructure,
        };
      }
      if (action === 'initiate_separation') {
        return {
          ...emp,
          status: 'Notice Period' as const,
          separation: {
            reason: payload.reason || 'Voluntary Resignation',
            resignationDate: payload.resignationDate || new Date().toISOString().split('T')[0],
            lastWorkingDay: payload.lastWorkingDay || '',
            clearanceStatus: 'In Progress' as const,
          },
        };
      }
      if (action === 'complete_separation') {
        return {
          ...emp,
          status: 'Separated' as const,
          separation: { ...(emp.separation || {}), clearanceStatus: 'Cleared' as const },
        };
      }
      if (action === 'toggle_checklist' && payload.itemId) {
        return {
          ...emp,
          onboardingChecklist: emp.onboardingChecklist.map((it) =>
            it.id === payload.itemId ? { ...it, completed: !it.completed } : it
          ),
        };
      }
      return emp;
    });
    saveLocalSnapshot({ ...hrCache, employees: nextEmployees });
    return nextEmployees.find((e) => e.id === id) || null;
  },

  async deleteEmployee(id: string): Promise<void> {
    await hrRequest(`/employees/${id}`, { method: 'DELETE' });
    saveLocalSnapshot({
      ...hrCache,
      employees: hrCache.employees.filter((e) => e.id !== id),
    });
  },

  removeEmployeeLocalByEmail(email: string): void {
    const clean = (email || '').toLowerCase().trim();
    if (!clean) return;
    saveLocalSnapshot({
      ...hrCache,
      employees: hrCache.employees.filter((e) => (e.email || '').toLowerCase().trim() !== clean),
    });
  },

  // Attendance & Shifts
  async markAttendance(payload: Partial<HrAttendanceRecord>): Promise<HrAttendanceRecord> {
    const res = await hrRequest<HrAttendanceRecord>('/attendance/mark', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const date = payload.date || new Date().toISOString().split('T')[0];
    const rec: HrAttendanceRecord = res.data || {
      id: `att-${payload.employeeId}-${date}`,
      employeeId: payload.employeeId || '',
      employeeName: payload.employeeName || '',
      employeeCode: payload.employeeCode || '',
      department: payload.department || '',
      date,
      clockIn: payload.clockIn || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      clockOut: payload.clockOut || '',
      workHours: payload.workHours || (payload.clockOut ? 8.5 : 1.0),
      status: payload.status || 'Present',
      location: payload.location || 'Web Check-In',
      shiftName: payload.shiftName || 'Studio General Shift',
    };
    const existsIdx = hrCache.attendance.findIndex((a) => a.employeeId === rec.employeeId && a.date === rec.date);
    const nextAtt = [...hrCache.attendance];
    if (existsIdx !== -1) nextAtt[existsIdx] = { ...nextAtt[existsIdx], ...rec };
    else nextAtt.unshift(rec);
    saveLocalSnapshot({ ...hrCache, attendance: nextAtt });
    return rec;
  },

  async decideRegularization(id: string, decision: 'Approved' | 'Rejected'): Promise<void> {
    await hrRequest(`/attendance/regularize/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    });
    const nextAtt = hrCache.attendance.map((a) => {
      if (a.id !== id) return a;
      if (decision === 'Approved') {
        return {
          ...a,
          status: 'Regularized' as const,
          clockIn: a.regularizationRequest?.requestedClockIn || '09:30 AM',
          clockOut: a.regularizationRequest?.requestedClockOut || '06:30 PM',
          workHours: 9.0,
          regularizationRequest: a.regularizationRequest
            ? { ...a.regularizationRequest, status: 'Approved' as const }
            : undefined,
        };
      }
      return {
        ...a,
        regularizationRequest: a.regularizationRequest
          ? { ...a.regularizationRequest, status: 'Rejected' as const }
          : undefined,
      };
    });
    saveLocalSnapshot({ ...hrCache, attendance: nextAtt });
  },

  async createShift(payload: Partial<HrShift>): Promise<HrShift> {
    const res = await hrRequest<HrShift>('/shifts', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrShift = res.data || {
      id: `shift-${Date.now()}`,
      name: payload.name || 'Custom Shift',
      code: (payload.code || 'CSF').toUpperCase(),
      startTime: payload.startTime || '10:00',
      endTime: payload.endTime || '19:00',
      graceMinutes: Number(payload.graceMinutes) || 15,
      minHours: Number(payload.minHours) || 8.5,
      weekOffs: payload.weekOffs || ['Sunday'],
      isNightShift: Boolean(payload.isNightShift),
    };
    saveLocalSnapshot({ ...hrCache, shifts: [...hrCache.shifts, created] });
    return created;
  },

  // Leaves & Holidays
  async createLeaveRequest(payload: Partial<HrLeaveRequest>): Promise<HrLeaveRequest> {
    const res = await hrRequest<HrLeaveRequest>('/leaves', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const created: HrLeaveRequest = res.data || {
      id: `lv-${Date.now()}`,
      employeeId: payload.employeeId || '',
      employeeName: payload.employeeName || '',
      employeeCode: payload.employeeCode || '',
      department: payload.department || '',
      leaveType: payload.leaveType || 'Casual Leave',
      fromDate: payload.fromDate || new Date().toISOString().split('T')[0],
      toDate: payload.toDate || payload.fromDate || new Date().toISOString().split('T')[0],
      days: Number(payload.days) || 1,
      isHalfDay: Boolean(payload.isHalfDay),
      reason: payload.reason || '',
      status: payload.status || 'Pending',
      appliedOn: new Date().toISOString().split('T')[0],
      reviewedBy: '',
      reviewerRemark: '',
    };
    saveLocalSnapshot({ ...hrCache, leaves: [created, ...hrCache.leaves] });
    return created;
  },

  async decideLeave(id: string, status: 'Approved' | 'Rejected', reviewerRemark = ''): Promise<void> {
    await hrRequest(`/leaves/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reviewerRemark }),
    });
    const targetLeave = hrCache.leaves.find((l) => l.id === id);
    const nextLeaves = hrCache.leaves.map((l) =>
      l.id === id ? { ...l, status, reviewerRemark, reviewedBy: 'HR Admin' } : l
    );
    let nextEmployees = hrCache.employees;
    if (status === 'Approved' && targetLeave && targetLeave.status !== 'Approved') {
      const mapKey: Record<string, keyof HrEmployee['leaveBalances'] | undefined> = {
        'Casual Leave': 'casual',
        'Sick Leave': 'sick',
        'Earned Leave': 'earned',
        'Comp-Off': 'compOff',
      };
      const balKey = mapKey[targetLeave.leaveType];
      if (balKey) {
        nextEmployees = hrCache.employees.map((e) => {
          if (e.id !== targetLeave.employeeId) return e;
          return {
            ...e,
            leaveBalances: {
              ...e.leaveBalances,
              [balKey]: Math.max(0, (e.leaveBalances[balKey] || 0) - (targetLeave.days || 1)),
            },
          };
        });
      }
    }
    saveLocalSnapshot({ ...hrCache, leaves: nextLeaves, employees: nextEmployees });
  },

  async createHoliday(payload: Partial<HrHoliday>): Promise<HrHoliday> {
    const res = await hrRequest<HrHoliday>('/holidays', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrHoliday = res.data || {
      id: `hol-${Date.now()}`,
      name: payload.name || 'Studio Holiday',
      date: payload.date || new Date().toISOString().split('T')[0],
      type: payload.type || 'Studio Holiday',
      locations: payload.locations || 'All Locations',
      description: payload.description || '',
    };
    saveLocalSnapshot({ ...hrCache, holidays: [...hrCache.holidays, created] });
    return created;
  },

  async deleteHoliday(id: string): Promise<void> {
    await hrRequest(`/holidays/${id}`, { method: 'DELETE' });
    saveLocalSnapshot({ ...hrCache, holidays: hrCache.holidays.filter((h) => h.id !== id) });
  },

  // Payroll & Expenses
  async runPayroll(month: number, year: number, bonusMap: Record<string, number> = {}): Promise<HrPayrollRun> {
    const res = await hrRequest<HrPayrollRun>('/payroll/run', {
      method: 'POST',
      body: JSON.stringify({ month, year, bonusMap }),
    });
    if (res.ok && res.data) {
      saveLocalSnapshot({ ...hrCache, payrollRuns: [res.data, ...hrCache.payrollRuns] });
      return res.data;
    }

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const activeEmps = hrCache.employees.filter((e) => e.status !== 'Separated');
    let totalGross = 0;
    let totalDeductions = 0;
    let totalNetPay = 0;

    const entries = activeEmps.map((emp) => {
      const s = emp.salaryStructure;
      const empAbsences = hrCache.attendance.filter((a) => a.employeeId === emp.id && a.status === 'Absent').length;
      const lopDays = empAbsences;
      const payableDays = Math.max(0, 30 - lopDays);
      const dailyRate = Math.round((s.basicMonthly + s.hraMonthly + s.specialAllowance) / 30);
      const lopDeduction = lopDays * dailyRate;
      const bonus = Number(bonusMap[emp.id]) || 0;
      const reimbursement = hrCache.expenses
        .filter((x) => x.employeeId === emp.id && x.status === 'Approved')
        .reduce((acc, x) => acc + x.amount, 0);
      const grossEarnings = s.basicMonthly + s.hraMonthly + s.specialAllowance + bonus + reimbursement;
      const empDed = s.pfDeduction + s.professionalTax + s.tdsMonthly + lopDeduction;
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
        bonus,
        reimbursement,
        grossEarnings,
        pf: s.pfDeduction,
        pt: s.professionalTax,
        tds: s.tdsMonthly,
        lopDeduction,
        totalDeductions: empDed,
        netPay,
        bankAccount: emp.bankDetails?.accountNumber
          ? `${emp.bankDetails.bankName} •••• ${emp.bankDetails.accountNumber.slice(-4)}`
          : 'Bank Transfer',
        pan: emp.bankDetails?.pan || 'PENDING',
        status: 'Processed',
      };
    });

    const newRun: HrPayrollRun = {
      id: `pay-${year}-${month}-${Date.now()}`,
      month,
      year,
      label: `${monthNames[month - 1]} ${year}`,
      status: 'Processed',
      processedAt: new Date().toISOString(),
      totalGross,
      totalDeductions,
      totalNetPay,
      employeeCount: entries.length,
      entries,
    };
    saveLocalSnapshot({ ...hrCache, payrollRuns: [newRun, ...hrCache.payrollRuns] });
    return newRun;
  },

  async updatePayrollStatus(id: string, status: HrPayrollRun['status']): Promise<void> {
    await hrRequest(`/payroll/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    const nextRuns = hrCache.payrollRuns.map((r) =>
      r.id === id
        ? {
            ...r,
            status,
            entries: status === 'Paid' ? r.entries.map((e) => ({ ...e, status: 'Paid' })) : r.entries,
          }
        : r
    );
    saveLocalSnapshot({ ...hrCache, payrollRuns: nextRuns });
  },

  async createExpense(payload: Partial<HrExpenseClaim>): Promise<HrExpenseClaim> {
    const res = await hrRequest<HrExpenseClaim>('/expenses', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrExpenseClaim = res.data || {
      id: `exp-${Date.now()}`,
      employeeId: payload.employeeId || '',
      employeeName: payload.employeeName || '',
      department: payload.department || '',
      title: payload.title || 'Shoot Expense',
      category: payload.category || 'Travel & Shoot',
      amount: Number(payload.amount) || 0,
      currency: 'INR',
      expenseDate: payload.expenseDate || new Date().toISOString().split('T')[0],
      receiptRef: payload.receiptRef || `REC-${Math.floor(1000 + Math.random() * 9000)}`,
      description: payload.description || '',
      status: 'Pending',
      reviewerNote: '',
    };
    saveLocalSnapshot({ ...hrCache, expenses: [created, ...hrCache.expenses] });
    return created;
  },

  async decideExpense(id: string, status: HrExpenseClaim['status'], reviewerNote = ''): Promise<void> {
    await hrRequest(`/expenses/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, reviewerNote }) });
    saveLocalSnapshot({
      ...hrCache,
      expenses: hrCache.expenses.map((e) => (e.id === id ? { ...e, status, reviewerNote } : e)),
    });
  },

  // Performance & ATS
  async createGoal(payload: Partial<HrGoal>): Promise<HrGoal> {
    const res = await hrRequest<HrGoal>('/goals', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrGoal = res.data || {
      id: `goal-${Date.now()}`,
      employeeId: payload.employeeId || '',
      employeeName: payload.employeeName || '',
      department: payload.department || '',
      title: payload.title || '',
      category: payload.category || 'OKR',
      targetMetric: payload.targetMetric || '100%',
      weightage: Number(payload.weightage) || 25,
      progress: Number(payload.progress) || 0,
      dueDate: payload.dueDate || '2026-12-31',
      status: 'On Track',
      cycle: payload.cycle || 'Q4 2026',
    };
    saveLocalSnapshot({ ...hrCache, goals: [created, ...hrCache.goals] });
    return created;
  },

  async updateGoal(id: string, updates: Partial<HrGoal>): Promise<void> {
    await hrRequest(`/goals/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
    saveLocalSnapshot({
      ...hrCache,
      goals: hrCache.goals.map((g) => {
        if (g.id !== id) return g;
        const nextProg = updates.progress !== undefined ? updates.progress : g.progress;
        return {
          ...g,
          ...updates,
          status: nextProg >= 100 ? 'Completed' : updates.status || g.status,
        };
      }),
    });
  },

  async updateAppraisal(id: string, updates: Partial<HrAppraisal>): Promise<void> {
    await hrRequest(`/appraisals/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
    saveLocalSnapshot({
      ...hrCache,
      appraisals: hrCache.appraisals.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    });
  },

  async createJob(payload: Partial<HrJobRequisition>): Promise<HrJobRequisition> {
    const res = await hrRequest<HrJobRequisition>('/jobs', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrJobRequisition = res.data || {
      id: `job-${Date.now()}`,
      jobCode: `REQ-CCM-${Math.floor(100 + Math.random() * 900)}`,
      title: payload.title || 'New Role',
      department: payload.department || 'Direction & Production',
      location: payload.location || 'Mumbai Studio HQ',
      employmentType: payload.employmentType || 'Full-Time',
      openings: Number(payload.openings) || 1,
      salaryRange: payload.salaryRange || '₹10L - ₹16L PA',
      priority: payload.priority || 'High',
      hiringManager: payload.hiringManager || 'Aarav Mehta',
      status: 'Open',
    };
    saveLocalSnapshot({ ...hrCache, jobs: [created, ...hrCache.jobs] });
    return created;
  },

  async createCandidate(payload: Partial<HrCandidate>): Promise<HrCandidate> {
    const res = await hrRequest<HrCandidate>('/candidates', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrCandidate = res.data || {
      id: `cand-${Date.now()}`,
      jobId: payload.jobId || '',
      jobTitle: payload.jobTitle || '',
      name: payload.name || '',
      email: payload.email || '',
      phone: payload.phone || '',
      experienceYears: Number(payload.experienceYears) || 2,
      currentCompany: payload.currentCompany || '',
      expectedCtc: Number(payload.expectedCtc) || 1200000,
      noticePeriodDays: Number(payload.noticePeriodDays) || 30,
      portfolioUrl: payload.portfolioUrl || '',
      stage: payload.stage || 'Applied',
      rating: Number(payload.rating) || 4,
      interviewer: payload.interviewer || 'HR Panel',
      interviewDate: payload.interviewDate || '',
      notes: payload.notes || '',
      appliedAt: new Date().toISOString().split('T')[0],
    };
    saveLocalSnapshot({ ...hrCache, candidates: [created, ...hrCache.candidates] });
    return created;
  },

  async updateCandidate(id: string, updates: Partial<HrCandidate>): Promise<void> {
    await hrRequest(`/candidates/${id}/stage`, { method: 'PATCH', body: JSON.stringify(updates) });
    saveLocalSnapshot({
      ...hrCache,
      candidates: hrCache.candidates.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    });
  },

  async convertCandidateToEmployee(candidate: HrCandidate): Promise<HrEmployee> {
    const res = await hrRequest<HrEmployee>(`/candidates/${candidate.id}/convert`, { method: 'POST' });
    if (res.ok && res.data) {
      const next = {
        ...hrCache,
        employees: [...hrCache.employees, res.data],
        candidates: hrCache.candidates.map((c) =>
          c.id === candidate.id ? { ...c, stage: 'Hired' as const } : c
        ),
      };
      saveLocalSnapshot(next);
      return res.data;
    }

    const parts = candidate.name.trim().split(' ');
    const job = hrCache.jobs.find((j) => j.id === candidate.jobId);
    const created = await this.createEmployee({
      firstName: parts[0] || 'New',
      lastName: parts.slice(1).join(' '),
      fullName: candidate.name,
      email: candidate.email,
      phone: candidate.phone,
      department: job?.department || 'Direction & Production',
      designation: candidate.jobTitle,
      workLocation: job?.location || 'Mumbai Studio HQ',
      status: 'Probation',
      annualCtc: candidate.expectedCtc || 1200000,
    });
    await this.updateCandidate(candidate.id, { stage: 'Hired' });
    return created;
  },

  // Assets, Helpdesk, Engagement, Policies & Meetings
  async createAsset(payload: Partial<HrAsset>): Promise<HrAsset> {
    const res = await hrRequest<HrAsset>('/assets', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrAsset = res.data || {
      id: `ast-${Date.now()}`,
      assetTag: payload.assetTag || `CCM-AST-${Math.floor(100 + Math.random() * 900)}`,
      name: payload.name || '',
      category: payload.category || 'Laptop',
      serialNumber: payload.serialNumber || '',
      purchaseDate: payload.purchaseDate || new Date().toISOString().split('T')[0],
      value: Number(payload.value) || 0,
      assignedToId: payload.assignedToId || '',
      assignedToName: payload.assignedToName || '',
      department: payload.department || 'IT Vault',
      condition: payload.condition || 'New',
      status: payload.assignedToId ? 'Assigned' : 'Available',
    };
    saveLocalSnapshot({ ...hrCache, assets: [created, ...hrCache.assets] });
    return created;
  },

  async assignAsset(
    id: string,
    payload: { assignedToId: string; assignedToName: string; status?: HrAsset['status'] }
  ): Promise<void> {
    await hrRequest(`/assets/${id}/assign`, { method: 'PATCH', body: JSON.stringify(payload) });
    saveLocalSnapshot({
      ...hrCache,
      assets: hrCache.assets.map((a) =>
        a.id === id
          ? {
              ...a,
              assignedToId: payload.assignedToId,
              assignedToName: payload.assignedToName,
              status: payload.status || (payload.assignedToId ? 'Assigned' : 'Available'),
            }
          : a
      ),
    });
  },

  async createTicket(payload: Partial<HrTicket>): Promise<HrTicket> {
    const res = await hrRequest<HrTicket>('/tickets', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrTicket = res.data || {
      id: `tkt-${Date.now()}`,
      ticketNumber: `HD-2026-${Math.floor(200 + Math.random() * 800)}`,
      employeeId: payload.employeeId || 'emp-101',
      employeeName: payload.employeeName || 'Team Member',
      department: payload.department || 'Production',
      category: payload.category || 'IT & Hardware',
      subject: payload.subject || '',
      description: payload.description || '',
      priority: payload.priority || 'Medium',
      status: 'Open',
      assignedTo: payload.assignedTo || 'HR & IT Desk',
      resolutionNote: '',
    };
    saveLocalSnapshot({ ...hrCache, tickets: [created, ...hrCache.tickets] });
    return created;
  },

  async updateTicket(id: string, updates: Partial<HrTicket>): Promise<void> {
    await hrRequest(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
    saveLocalSnapshot({
      ...hrCache,
      tickets: hrCache.tickets.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    });
  },

  async createAnnouncement(payload: Partial<HrAnnouncement>): Promise<HrAnnouncement> {
    const res = await hrRequest<HrAnnouncement>('/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const created: HrAnnouncement = res.data || {
      id: `ann-${Date.now()}`,
      type: payload.type || 'announcement',
      title: payload.title || '',
      content: payload.content || '',
      authorName: payload.authorName || 'HR Admin',
      authorEmail: payload.authorEmail || '',
      authorAvatar: payload.authorAvatar || '',
      authorRole: payload.authorRole || 'Administration',
      targetEmployeeName: payload.targetEmployeeName || '',
      badge: payload.badge || (payload.type === 'kudos' ? 'Team Kudos' : 'Announcement'),
      badgeImageUrl: payload.badgeImageUrl || '',
      pinned: Boolean(payload.pinned),
      likes: 1,
      pollOptions: payload.pollOptions || [],
      imageUrl: payload.imageUrl || '',
      featured: Boolean(payload.featured),
    };
    saveLocalSnapshot({ ...hrCache, announcements: [created, ...hrCache.announcements] });
    return created;
  },

  async addFeedImage(payload: { title: string; url: string; category?: string }): Promise<HrFeedImage> {
    const res = await hrRequest<HrFeedImage>('/feed-images', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const created: HrFeedImage = res.data || {
      id: `fimg-${Date.now()}`,
      title: payload.title.trim() || 'Studio Art',
      url: payload.url.trim(),
      category: payload.category || 'Featured Art',
      isDefault: false,
    };
    const nextImages = [created, ...(hrCache.feedImages || [])];
    saveLocalSnapshot({ ...hrCache, feedImages: nextImages });
    return created;
  },

  async uploadFeedImage(
    file: File,
    title?: string
  ): Promise<{ ok: boolean; data?: HrFeedImage; message?: string }> {
    const token = getStoredToken();
    try {
      const formData = new FormData();
      formData.append('image', file);
      if (title) formData.append('title', title);
      const res = await fetch(`${API_BASE}/admin/hr/feed-images/upload`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.data) {
        const nextImages = [json.data, ...(hrCache.feedImages || [])];
        saveLocalSnapshot({ ...hrCache, feedImages: nextImages });
        return { ok: true, data: json.data };
      }
      return { ok: false, message: json.message || 'Upload failed' };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'Upload failed' };
    }
  },

  async deleteFeedImage(id: string): Promise<void> {
    await hrRequest(`/feed-images/${id}`, { method: 'DELETE' });
    saveLocalSnapshot({
      ...hrCache,
      feedImages: (hrCache.feedImages || []).filter((img) => img.id !== id),
    });
  },

  async addBadge(payload: { title: string; url: string }): Promise<HrBadge> {
    const res = await hrRequest<HrBadge>('/badges', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const created: HrBadge = res.data || {
      id: `badge-${Date.now()}`,
      title: payload.title.trim() || 'Studio Badge',
      url: payload.url.trim(),
      isDefault: false,
    };
    const nextBadges = mergeBadgeLists([created], hrCache.badges);
    saveLocalSnapshot({ ...hrCache, badges: nextBadges });
    return created;
  },

  async uploadBadge(
    file: File,
    title?: string
  ): Promise<{ ok: boolean; data?: HrBadge; message?: string }> {
    const token = getStoredToken();
    const cleanTitle = (title || file.name.replace(/\.[^.]+$/, '') || 'Studio Badge').trim();
    try {
      const formData = new FormData();
      formData.append('badge', file);
      formData.append('title', cleanTitle);
      const res = await fetch(`${API_BASE}/admin/hr/badges/upload`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.data) {
        const nextBadges = mergeBadgeLists([json.data], hrCache.badges);
        saveLocalSnapshot({ ...hrCache, badges: nextBadges });
        return { ok: true, data: json.data };
      }
      if (res.status >= 400 && res.status < 500) {
        return { ok: false, message: json.message || 'Badge upload denied' };
      }
    } catch {
      // Fallback to local data URL when backend is unreachable
    }

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });
      const localBadge: HrBadge = {
        id: `badge-local-${Date.now()}`,
        title: cleanTitle,
        url: dataUrl,
        addedBy: 'Admin',
        isDefault: false,
      };
      const nextBadges = mergeBadgeLists([localBadge], hrCache.badges);
      saveLocalSnapshot({ ...hrCache, badges: nextBadges });
      return { ok: true, data: localBadge };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'Badge upload failed' };
    }
  },

  async deleteBadge(id: string): Promise<void> {
    await hrRequest(`/badges/${id}`, { method: 'DELETE' });
    saveLocalSnapshot({
      ...hrCache,
      badges: (hrCache.badges || []).filter((b) => b.id !== id),
    });
  },

  async interactAnnouncement(
    id: string,
    action: 'like' | 'unlike' | 'vote' | 'comment',
    optionId?: string,
    commentPayload?: { text: string; author?: string; authorEmail?: string; authorAvatar?: string }
  ): Promise<HrAnnouncement | null> {
    const res = await hrRequest<HrAnnouncement>(`/announcements/${id}/interact`, {
      method: 'PATCH',
      body: JSON.stringify({
        action,
        optionId,
        text: commentPayload?.text,
      }),
    });

    if (res.ok && res.data) {
      const updatedPost = res.data;
      const exists = hrCache.announcements.some((a) => a.id === updatedPost.id);
      const nextAnnouncements = exists
        ? hrCache.announcements.map((a) => (a.id === updatedPost.id ? { ...a, ...updatedPost } : a))
        : [...hrCache.announcements, updatedPost];
      saveLocalSnapshot({ ...hrCache, announcements: nextAnnouncements });
      return updatedPost;
    }

    const nextAnnouncements = hrCache.announcements.map((a) => {
      if (a.id !== id) return a;
      if (action === 'like') return { ...a, likes: (a.likes || 0) + 1 };
      if (action === 'unlike') return { ...a, likes: Math.max(0, (a.likes || 0) - 1) };
      if (action === 'comment' && commentPayload?.text) {
        return {
          ...a,
          comments: [
            ...(a.comments || []),
            {
              id: `cmt-${Date.now()}`,
              author: commentPayload.author || 'Team Member',
              authorEmail: commentPayload.authorEmail || '',
              authorAvatar: commentPayload.authorAvatar || '',
              text: commentPayload.text,
              createdAt: new Date().toISOString(),
            },
          ],
        };
      }
      if (action === 'vote' && optionId) {
        return {
          ...a,
          pollOptions: a.pollOptions.map((o) =>
            o.id === optionId ? { ...o, votes: o.votes + 1 } : o
          ),
        };
      }
      return a;
    });
    saveLocalSnapshot({ ...hrCache, announcements: nextAnnouncements });
    return nextAnnouncements.find((a) => a.id === id) || null;
  },

  async createPolicy(payload: Partial<HrPolicy>): Promise<HrPolicy> {
    const res = await hrRequest<HrPolicy>('/policies', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrPolicy = res.data || {
      id: `hrpol-${Date.now()}`,
      title: payload.title || '',
      category: payload.category || 'Code of Conduct',
      version: payload.version || 'v1.0',
      effectiveDate: payload.effectiveDate || new Date().toISOString().split('T')[0],
      summary: payload.summary || '',
      acknowledgedCount: 1,
      totalEmployees: hrCache.employees.length,
    };
    saveLocalSnapshot({ ...hrCache, policies: [created, ...hrCache.policies] });
    return created;
  },

  async createMeeting(payload: Partial<HrMeeting>): Promise<HrMeeting> {
    const res = await hrRequest<HrMeeting>('/meetings', { method: 'POST', body: JSON.stringify(payload) });
    const created: HrMeeting = res.data || {
      id: `mtg-${Date.now()}`,
      title: payload.title || '',
      type: payload.type || '1-on-1 Check-in',
      date: payload.date || new Date().toISOString().split('T')[0],
      startTime: payload.startTime || '11:00',
      endTime: payload.endTime || '12:00',
      organizer: payload.organizer || 'HR Admin',
      attendees: payload.attendees || [],
      locationOrLink: payload.locationOrLink || 'Studio Boardroom A',
      agenda: payload.agenda || '',
      status: 'Scheduled',
      notes: '',
    };
    saveLocalSnapshot({ ...hrCache, meetings: [created, ...hrCache.meetings] });
    return created;
  },

  async updateMeeting(id: string, updates: Partial<HrMeeting>): Promise<void> {
    await hrRequest(`/meetings/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
    saveLocalSnapshot({
      ...hrCache,
      meetings: hrCache.meetings.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    });
  },
};
