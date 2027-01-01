import mongoose from 'mongoose';

const baseOpts = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc, ret) => {
      if (!ret.id && ret._id) ret.id = ret._id.toString();
      delete ret.__v;
      return ret;
    },
  },
};

const employeeSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    employeeCode: { type: String, required: true, unique: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, default: '', trim: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    department: { type: String, required: true, default: 'Production' },
    designation: { type: String, required: true, default: 'Creative Specialist' },
    reportingManagerId: { type: String, default: '' },
    reportingManagerName: { type: String, default: 'Self / Founder' },
    workLocation: { type: String, default: 'Mumbai Studio HQ' },
    employmentType: {
      type: String,
      enum: ['Full-Time', 'Contract', 'Freelance Crew', 'Intern'],
      default: 'Full-Time',
    },
    status: {
      type: String,
      enum: ['Active', 'Probation', 'Notice Period', 'On Leave', 'Separated'],
      default: 'Active',
    },
    dateOfJoining: { type: String, required: true },
    dob: { type: String, default: '' },
    gender: { type: String, default: 'Prefer not to say' },
    shiftId: { type: String, default: 'shift-general' },
    shiftName: { type: String, default: 'Studio General (09:30 - 18:30)' },
    avatarColor: { type: String, default: '#ff5121' },
    avatarUrl: { type: String, default: '' },
    bankDetails: {
      bankName: { type: String, default: 'HDFC Bank' },
      accountNumber: { type: String, default: '' },
      ifsc: { type: String, default: '' },
      pan: { type: String, default: '' },
      uan: { type: String, default: '' },
    },
    salaryStructure: {
      annualCtc: { type: Number, default: 1200000 },
      basicMonthly: { type: Number, default: 50000 },
      hraMonthly: { type: Number, default: 25000 },
      specialAllowance: { type: Number, default: 20000 },
      pfDeduction: { type: Number, default: 1800 },
      professionalTax: { type: Number, default: 200 },
      tdsMonthly: { type: Number, default: 4500 },
    },
    leaveBalances: {
      casual: { type: Number, default: 8 },
      sick: { type: Number, default: 8 },
      earned: { type: Number, default: 15 },
      compOff: { type: Number, default: 2 },
    },
    onboardingChecklist: [
      {
        id: String,
        label: String,
        completed: { type: Boolean, default: false },
      },
    ],
    documents: [
      {
        id: String,
        name: String,
        docType: String,
        status: { type: String, enum: ['Verified', 'Pending', 'Uploaded'], default: 'Pending' },
        uploadedAt: String,
      },
    ],
    separation: {
      reason: String,
      resignationDate: String,
      lastWorkingDay: String,
      clearanceStatus: { type: String, enum: ['None', 'In Progress', 'Cleared'], default: 'None' },
    },
  },
  baseOpts
);

const attendanceSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, required: true },
    employeeCode: { type: String, default: '' },
    department: { type: String, default: '' },
    date: { type: String, required: true, index: true },
    clockIn: { type: String, default: '' },
    clockOut: { type: String, default: '' },
    workHours: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['Present', 'Late', 'Half-Day', 'Absent', 'WFH', 'On-Set', 'On Leave', 'Regularized'],
      default: 'Present',
    },
    location: { type: String, default: 'Mumbai Studio HQ' },
    shiftName: { type: String, default: 'Studio General' },
    regularizationRequest: {
      requestedClockIn: String,
      requestedClockOut: String,
      reason: String,
      status: { type: String, enum: ['Pending', 'Approved', 'Rejected'] },
      requestedAt: String,
    },
  },
  baseOpts
);

const shiftSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    name: { type: String, required: true },
    code: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    graceMinutes: { type: Number, default: 15 },
    minHours: { type: Number, default: 8.5 },
    weekOffs: [{ type: String }],
    isNightShift: { type: Boolean, default: false },
  },
  baseOpts
);

const leaveRequestSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, required: true },
    employeeCode: { type: String, default: '' },
    department: { type: String, default: '' },
    leaveType: {
      type: String,
      enum: ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Comp-Off', 'Loss of Pay'],
      required: true,
    },
    fromDate: { type: String, required: true },
    toDate: { type: String, required: true },
    days: { type: Number, required: true, default: 1 },
    isHalfDay: { type: Boolean, default: false },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
      default: 'Pending',
    },
    appliedOn: { type: String, default: () => new Date().toISOString().split('T')[0] },
    reviewedBy: { type: String, default: '' },
    reviewerRemark: { type: String, default: '' },
  },
  baseOpts
);

const leavePolicySchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    name: { type: String, required: true },
    code: { type: String, required: true },
    annualQuota: { type: Number, required: true },
    accrualType: { type: String, enum: ['Monthly', 'Quarterly', 'Annual Upfront'], default: 'Monthly' },
    carryForwardLimit: { type: Number, default: 5 },
    encashable: { type: Boolean, default: false },
    requiresDocumentAfterDays: { type: Number, default: 2 },
    color: { type: String, default: '#055dff' },
  },
  baseOpts
);

const holidaySchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    name: { type: String, required: true },
    date: { type: String, required: true },
    type: {
      type: String,
      enum: ['National', 'Regional', 'Studio Holiday', 'Optional'],
      default: 'National',
    },
    locations: { type: String, default: 'All Locations' },
    description: { type: String, default: '' },
  },
  baseOpts
);

const payrollRunSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    month: { type: Number, required: true },
    year: { type: Number, required: true },
    label: { type: String, required: true },
    status: {
      type: String,
      enum: ['Draft', 'Processed', 'Locked', 'Paid'],
      default: 'Processed',
    },
    processedAt: { type: String, default: () => new Date().toISOString() },
    totalGross: { type: Number, default: 0 },
    totalDeductions: { type: Number, default: 0 },
    totalNetPay: { type: Number, default: 0 },
    employeeCount: { type: Number, default: 0 },
    entries: [
      {
        employeeId: String,
        employeeCode: String,
        employeeName: String,
        department: String,
        designation: String,
        payableDays: Number,
        lopDays: Number,
        basic: Number,
        hra: Number,
        specialAllowance: Number,
        bonus: Number,
        reimbursement: Number,
        grossEarnings: Number,
        pf: Number,
        pt: Number,
        tds: Number,
        lopDeduction: Number,
        totalDeductions: Number,
        netPay: Number,
        bankAccount: String,
        pan: String,
        status: { type: String, default: 'Processed' },
      },
    ],
  },
  baseOpts
);

const expenseClaimSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    department: { type: String, default: '' },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['Travel & Shoot', 'Equipment Rental', 'Meals & Hospitality', 'Software & Licenses', 'Medical'],
      default: 'Travel & Shoot',
    },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    expenseDate: { type: String, required: true },
    receiptRef: { type: String, default: '' },
    description: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Reimbursed'],
      default: 'Pending',
    },
    reviewerNote: { type: String, default: '' },
  },
  baseOpts
);

const goalSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    department: { type: String, default: '' },
    title: { type: String, required: true },
    category: { type: String, enum: ['OKR', 'KRA', 'KPI', 'Skill'], default: 'OKR' },
    targetMetric: { type: String, default: '100% Completion' },
    weightage: { type: Number, default: 25 },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    dueDate: { type: String, required: true },
    status: {
      type: String,
      enum: ['Not Started', 'On Track', 'At Risk', 'Completed'],
      default: 'On Track',
    },
    cycle: { type: String, default: 'Q4 2026' },
  },
  baseOpts
);

const appraisalSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    cycleName: { type: String, default: 'Annual Appraisal FY 2026' },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    department: { type: String, default: '' },
    designation: { type: String, default: '' },
    selfRating: { type: Number, default: 4.0 },
    managerRating: { type: Number, default: 4.2 },
    finalRating: { type: Number, default: 4.2 },
    ratingBand: {
      type: String,
      enum: ['Top Talent', 'Exceeds Expectations', 'Meets Expectations', 'Needs Improvement'],
      default: 'Exceeds Expectations',
    },
    incrementPct: { type: Number, default: 12 },
    recommendedPromotion: { type: String, default: '' },
    managerFeedback: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending Self Review', 'Manager Review', 'HR Calibration', 'Finalized'],
      default: 'Manager Review',
    },
  },
  baseOpts
);

const jobRequisitionSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    jobCode: { type: String, required: true },
    title: { type: String, required: true },
    department: { type: String, required: true },
    location: { type: String, default: 'Mumbai Studio HQ' },
    employmentType: { type: String, default: 'Full-Time' },
    openings: { type: Number, default: 1 },
    salaryRange: { type: String, default: '₹12L - ₹18L PA' },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'High' },
    hiringManager: { type: String, default: 'Shiva M.' },
    status: { type: String, enum: ['Open', 'On Hold', 'Closed'], default: 'Open' },
  },
  baseOpts
);

const candidateSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    jobId: { type: String, required: true },
    jobTitle: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: '' },
    experienceYears: { type: Number, default: 3 },
    currentCompany: { type: String, default: '' },
    expectedCtc: { type: Number, default: 1400000 },
    noticePeriodDays: { type: Number, default: 30 },
    portfolioUrl: { type: String, default: '' },
    stage: {
      type: String,
      enum: ['Applied', 'Screening', 'Technical Round', 'Final Interview', 'Offer Released', 'Hired', 'Rejected'],
      default: 'Applied',
    },
    rating: { type: Number, default: 4 },
    interviewer: { type: String, default: 'Panel Lead' },
    interviewDate: { type: String, default: '' },
    notes: { type: String, default: '' },
    appliedAt: { type: String, default: () => new Date().toISOString().split('T')[0] },
  },
  baseOpts
);

const assetSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    assetTag: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ['Laptop', 'Cinema Camera', 'Optics & Lens', 'Monitor', 'Access Card', 'Mobile / Tablet', 'Audio Gear'],
      default: 'Laptop',
    },
    serialNumber: { type: String, default: '' },
    purchaseDate: { type: String, default: '' },
    value: { type: Number, default: 0 },
    assignedToId: { type: String, default: '' },
    assignedToName: { type: String, default: '' },
    department: { type: String, default: '' },
    condition: { type: String, enum: ['New', 'Good', 'Needs Service'], default: 'Good' },
    status: {
      type: String,
      enum: ['Available', 'Assigned', 'Under Maintenance', 'Retired'],
      default: 'Available',
    },
  },
  baseOpts
);

const ticketSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    ticketNumber: { type: String, required: true, unique: true },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    department: { type: String, default: '' },
    category: {
      type: String,
      enum: ['Payroll Query', 'IT & Hardware', 'Leave & Attendance', 'Policy & Letters', 'Studio Facilities'],
      default: 'IT & Hardware',
    },
    subject: { type: String, required: true },
    description: { type: String, default: '' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' },
    status: { type: String, enum: ['Open', 'In Progress', 'Resolved', 'Closed'], default: 'Open' },
    assignedTo: { type: String, default: 'HR Ops Desk' },
    resolutionNote: { type: String, default: '' },
  },
  baseOpts
);

const announcementSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    type: { type: String, enum: ['announcement', 'kudos', 'poll'], default: 'announcement' },
    title: { type: String, required: true },
    content: { type: String, required: true },
    authorName: { type: String, default: 'People & Culture Team' },
    authorEmail: { type: String, default: '' },
    authorAvatar: { type: String, default: '' },
    authorRole: { type: String, default: 'HR Admin' },
    targetEmployeeName: { type: String, default: '' },
    badge: { type: String, default: '' },
    badgeImageUrl: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },
    likes: { type: Number, default: 0 },
    likedBy: [{ type: String }],
    comments: [
      {
        id: String,
        author: String,
        authorEmail: String,
        authorAvatar: String,
        text: String,
        createdAt: String,
      },
    ],
    pollOptions: [
      {
        id: String,
        label: String,
        votes: { type: Number, default: 0 },
      },
    ],
  },
  baseOpts
);

const meetingSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    title: { type: String, required: true },
    type: {
      type: String,
      enum: [
        '1-on-1 Check-in',
        'Interview Panel',
        'Appraisal Review',
        'Production Standup',
        'All-Hands Townhall',
        'Onboarding Orientation',
      ],
      default: '1-on-1 Check-in',
    },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    organizer: { type: String, default: 'HR Admin' },
    attendees: [{ type: String }],
    locationOrLink: { type: String, default: 'Studio Boardroom A / Google Meet' },
    agenda: { type: String, default: '' },
    status: { type: String, enum: ['Scheduled', 'In Progress', 'Completed', 'Cancelled'], default: 'Scheduled' },
    notes: { type: String, default: '' },
  },
  baseOpts
);

const policySchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['Leave & Attendance', 'Code of Conduct', 'Payroll & Reimbursement', 'IT & Data Security', 'Set Safety'],
      default: 'Code of Conduct',
    },
    version: { type: String, default: 'v2.1' },
    effectiveDate: { type: String, default: '2026-01-01' },
    summary: { type: String, required: true },
    acknowledgedCount: { type: Number, default: 0 },
    totalEmployees: { type: Number, default: 8 },
  },
  baseOpts
);

export const HrEmployee = mongoose.model('HrEmployee', employeeSchema);
export const HrAttendance = mongoose.model('HrAttendance', attendanceSchema);
export const HrShift = mongoose.model('HrShift', shiftSchema);
export const HrLeaveRequest = mongoose.model('HrLeaveRequest', leaveRequestSchema);
export const HrLeavePolicy = mongoose.model('HrLeavePolicy', leavePolicySchema);
export const HrHoliday = mongoose.model('HrHoliday', holidaySchema);
export const HrPayrollRun = mongoose.model('HrPayrollRun', payrollRunSchema);
export const HrExpenseClaim = mongoose.model('HrExpenseClaim', expenseClaimSchema);
export const HrGoal = mongoose.model('HrGoal', goalSchema);
export const HrAppraisal = mongoose.model('HrAppraisal', appraisalSchema);
export const HrJobRequisition = mongoose.model('HrJobRequisition', jobRequisitionSchema);
export const HrCandidate = mongoose.model('HrCandidate', candidateSchema);
export const HrAsset = mongoose.model('HrAsset', assetSchema);
export const HrTicket = mongoose.model('HrTicket', ticketSchema);
export const HrAnnouncement = mongoose.model('HrAnnouncement', announcementSchema);
export const HrMeeting = mongoose.model('HrMeeting', meetingSchema);
export const HrPolicy = mongoose.model('HrPolicy', policySchema);

const feedImageSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    title: { type: String, required: true },
    url: { type: String, required: true },
    addedBy: { type: String, default: 'Admin' },
  },
  baseOpts
);

export const HrFeedImage = mongoose.model('HrFeedImage', feedImageSchema);

const badgeSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    title: { type: String, required: true },
    url: { type: String, required: true },
    addedBy: { type: String, default: 'Admin' },
    isDefault: { type: Boolean, default: false },
  },
  baseOpts
);

export const HrBadge = mongoose.model('HrBadge', badgeSchema);
