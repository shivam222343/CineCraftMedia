export type EmploymentType = 'Full-Time' | 'Contract' | 'Freelance Crew' | 'Intern';
export type EmployeeStatus = 'Active' | 'Probation' | 'Notice Period' | 'On Leave' | 'Separated';

export interface HrOnboardingTask {
  id: string;
  label: string;
  completed: boolean;
}

export interface HrDocumentItem {
  id: string;
  name: string;
  docType: string;
  status: 'Verified' | 'Pending' | 'Uploaded';
  uploadedAt: string;
}

export interface HrSalaryStructure {
  annualCtc: number;
  basicMonthly: number;
  hraMonthly: number;
  specialAllowance: number;
  pfDeduction: number;
  professionalTax: number;
  tdsMonthly: number;
}

export interface HrEmployee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  reportingManagerId: string;
  reportingManagerName: string;
  workLocation: string;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  dateOfJoining: string;
  dob: string;
  gender: string;
  shiftId: string;
  shiftName: string;
  avatarColor: string;
  avatarUrl?: string;
  portalRole?: 'admin' | 'member';
  portalActive?: boolean;
  isOwner?: boolean;
  passwordSet?: boolean;
  bankDetails: {
    bankName: string;
    accountNumber: string;
    ifsc: string;
    pan: string;
    uan: string;
  };
  salaryStructure: HrSalaryStructure;
  leaveBalances: {
    casual: number;
    sick: number;
    earned: number;
    compOff: number;
  };
  onboardingChecklist: HrOnboardingTask[];
  documents: HrDocumentItem[];
  separation?: {
    reason?: string;
    resignationDate?: string;
    lastWorkingDay?: string;
    clearanceStatus?: 'None' | 'In Progress' | 'Cleared';
  };
}

export type AttendanceStatus =
  | 'Present'
  | 'Late'
  | 'Half-Day'
  | 'Absent'
  | 'WFH'
  | 'On-Set'
  | 'On Leave'
  | 'Regularized';

export interface HrAttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  date: string;
  clockIn: string;
  clockOut: string;
  workHours: number;
  status: AttendanceStatus;
  location: string;
  shiftName: string;
  regularizationRequest?: {
    requestedClockIn: string;
    requestedClockOut: string;
    reason: string;
    status: 'Pending' | 'Approved' | 'Rejected';
    requestedAt: string;
  };
}

export interface HrShift {
  id: string;
  name: string;
  code: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  minHours: number;
  weekOffs: string[];
  isNightShift: boolean;
}

export type LeaveType = 'Casual Leave' | 'Sick Leave' | 'Earned Leave' | 'Comp-Off' | 'Loss of Pay';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface HrLeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  days: number;
  isHalfDay: boolean;
  reason: string;
  status: LeaveStatus;
  appliedOn: string;
  reviewedBy: string;
  reviewerRemark: string;
}

export interface HrLeavePolicy {
  id: string;
  name: string;
  code: string;
  annualQuota: number;
  accrualType: 'Monthly' | 'Quarterly' | 'Annual Upfront';
  carryForwardLimit: number;
  encashable: boolean;
  requiresDocumentAfterDays: number;
  color: string;
}

export interface HrHoliday {
  id: string;
  name: string;
  date: string;
  type: 'National' | 'Regional' | 'Studio Holiday' | 'Optional';
  locations: string;
  description: string;
}

export interface HrPayrollEntry {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  designation: string;
  payableDays: number;
  lopDays: number;
  basic: number;
  hra: number;
  specialAllowance: number;
  bonus: number;
  reimbursement: number;
  grossEarnings: number;
  pf: number;
  pt: number;
  tds: number;
  lopDeduction: number;
  totalDeductions: number;
  netPay: number;
  bankAccount: string;
  pan: string;
  status: string;
}

export interface HrPayrollRun {
  id: string;
  month: number;
  year: number;
  label: string;
  status: 'Draft' | 'Processed' | 'Locked' | 'Paid';
  processedAt: string;
  totalGross: number;
  totalDeductions: number;
  totalNetPay: number;
  employeeCount: number;
  entries: HrPayrollEntry[];
}

export interface HrExpenseClaim {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  title: string;
  category: 'Travel & Shoot' | 'Equipment Rental' | 'Meals & Hospitality' | 'Software & Licenses' | 'Medical';
  amount: number;
  currency: string;
  expenseDate: string;
  receiptRef: string;
  description: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Reimbursed';
  reviewerNote: string;
}

export interface HrGoal {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  title: string;
  category: 'OKR' | 'KRA' | 'KPI' | 'Skill';
  targetMetric: string;
  weightage: number;
  progress: number;
  dueDate: string;
  status: 'Not Started' | 'On Track' | 'At Risk' | 'Completed';
  cycle: string;
}

export interface HrAppraisal {
  id: string;
  cycleName: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  selfRating: number;
  managerRating: number;
  finalRating: number;
  ratingBand: 'Top Talent' | 'Exceeds Expectations' | 'Meets Expectations' | 'Needs Improvement';
  incrementPct: number;
  recommendedPromotion: string;
  managerFeedback: string;
  status: 'Pending Self Review' | 'Manager Review' | 'HR Calibration' | 'Finalized';
}

export interface HrJobRequisition {
  id: string;
  jobCode: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  openings: number;
  salaryRange: string;
  priority: 'High' | 'Medium' | 'Low';
  hiringManager: string;
  status: 'Open' | 'On Hold' | 'Closed';
}

export type CandidateStage =
  | 'Applied'
  | 'Screening'
  | 'Technical Round'
  | 'Final Interview'
  | 'Offer Released'
  | 'Hired'
  | 'Rejected';

export interface HrCandidate {
  id: string;
  jobId: string;
  jobTitle: string;
  name: string;
  email: string;
  phone: string;
  experienceYears: number;
  currentCompany: string;
  expectedCtc: number;
  noticePeriodDays: number;
  portfolioUrl: string;
  stage: CandidateStage;
  rating: number;
  interviewer: string;
  interviewDate: string;
  notes: string;
  appliedAt: string;
}

export interface HrAsset {
  id: string;
  assetTag: string;
  name: string;
  category: 'Laptop' | 'Cinema Camera' | 'Optics & Lens' | 'Monitor' | 'Access Card' | 'Mobile / Tablet' | 'Audio Gear';
  serialNumber: string;
  purchaseDate: string;
  value: number;
  assignedToId: string;
  assignedToName: string;
  department: string;
  condition: 'New' | 'Good' | 'Needs Service';
  status: 'Available' | 'Assigned' | 'Under Maintenance' | 'Retired';
}

export interface HrTicket {
  id: string;
  ticketNumber: string;
  employeeId: string;
  employeeName: string;
  department: string;
  category: 'Payroll Query' | 'IT & Hardware' | 'Leave & Attendance' | 'Policy & Letters' | 'Studio Facilities';
  subject: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  assignedTo: string;
  resolutionNote: string;
}

export interface HrFeedImage {
  id: string;
  title: string;
  url: string;
  category?: string;
  isDefault?: boolean;
  addedBy?: string;
  createdAt?: string;
}

export interface HrBadge {
  id: string;
  title: string;
  url: string;
  addedBy?: string;
  isDefault?: boolean;
  createdAt?: string;
}

export interface HrFeedComment {
  id?: string;
  author: string;
  authorEmail?: string;
  authorAvatar?: string;
  text: string;
  createdAt?: string;
}

export interface HrAnnouncement {
  id: string;
  type: 'announcement' | 'kudos' | 'poll';
  title: string;
  content: string;
  authorName: string;
  authorEmail?: string;
  authorAvatar?: string;
  authorRole: string;
  targetEmployeeName: string;
  badge: string;
  badgeImageUrl?: string;
  imageUrl?: string;
  featured?: boolean;
  pinned: boolean;
  likes: number;
  likedBy?: string[];
  comments?: HrFeedComment[];
  createdAt?: string;
  pollOptions: Array<{ id: string; label: string; votes: number }>;
}

export interface HrMeeting {
  id: string;
  title: string;
  type:
    | '1-on-1 Check-in'
    | 'Interview Panel'
    | 'Appraisal Review'
    | 'Production Standup'
    | 'All-Hands Townhall'
    | 'Onboarding Orientation';
  date: string;
  startTime: string;
  endTime: string;
  organizer: string;
  attendees: string[];
  locationOrLink: string;
  agenda: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
  notes: string;
}

export interface HrPolicy {
  id: string;
  title: string;
  category: 'Leave & Attendance' | 'Code of Conduct' | 'Payroll & Reimbursement' | 'IT & Data Security' | 'Set Safety';
  version: string;
  effectiveDate: string;
  summary: string;
  acknowledgedCount: number;
  totalEmployees: number;
}

export interface HrmsStoreSnapshot {
  employees: HrEmployee[];
  attendance: HrAttendanceRecord[];
  shifts: HrShift[];
  leaves: HrLeaveRequest[];
  leavePolicies: HrLeavePolicy[];
  holidays: HrHoliday[];
  payrollRuns: HrPayrollRun[];
  expenses: HrExpenseClaim[];
  goals: HrGoal[];
  appraisals: HrAppraisal[];
  jobs: HrJobRequisition[];
  candidates: HrCandidate[];
  assets: HrAsset[];
  tickets: HrTicket[];
  announcements: HrAnnouncement[];
  feedImages?: HrFeedImage[];
  badges?: HrBadge[];
  meetings: HrMeeting[];
  policies: HrPolicy[];
}
