import mongoose, { Schema, Document } from 'mongoose';

// ============== Employee Model ==============
export interface IEmployee extends Document {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: Date;
  gender: 'male' | 'female' | 'other';
  maritalStatus: 'single' | 'married' | 'divorced' | 'widowed';
  nationality: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  department: string;
  designation: string;
  reportingTo?: string;
  employmentType: 'full-time' | 'part-time' | 'contract' | 'intern';
  joiningDate: Date;
  confirmationDate?: Date;
  resignationDate?: Date;
  lastWorkingDate?: Date;
  status: 'active' | 'on-leave' | 'resigned' | 'terminated' | 'retired';
  bankDetails: {
    accountNumber: string;
    bankName: string;
    ifscCode: string;
    accountHolderName: string;
  };
  documents: Array<{
    type: string;
    number: string;
    expiryDate?: Date;
    fileUrl?: string;
  }>;
  qualifications: Array<{
    degree: string;
    institution: string;
    year: number;
    grade?: string;
  }>;
  experience: Array<{
    company: string;
    designation: string;
    fromDate: Date;
    toDate: Date;
    description?: string;
  }>;
  skills: string[];
  salary: {
    basic: number;
    hra: number;
    conveyance: number;
    medical: number;
    special: number;
    bonus: number;
    grossSalary: number;
    deductions: {
      pf: number;
      esi: number;
      tax: number;
      other: number;
    };
    netSalary: number;
  };
  leaveBalance: {
    casual: number;
    sick: number;
    earned: number;
    maternity: number;
    paternity: number;
    unpaid: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const EmployeeSchema: Schema = new Schema({
  employeeId: { 
    type: String, 
    required: true, 
    unique: true,
    index: true
  },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  dateOfBirth: { type: Date, required: true },
  gender: { 
    type: String, 
    enum: ['male', 'female', 'other'],
    required: true
  },
  maritalStatus: { 
    type: String, 
    enum: ['single', 'married', 'divorced', 'widowed'],
    default: 'single'
  },
  nationality: { type: String, default: 'Indian' },
  address: {
    street: { type: String },
    city: { type: String },
    state: { type: String },
    country: { type: String, default: 'India' },
    postalCode: { type: String }
  },
  emergencyContact: {
    name: { type: String },
    relationship: { type: String },
    phone: { type: String }
  },
  department: { type: String, required: true, index: true },
  designation: { type: String, required: true },
  reportingTo: { type: String },
  employmentType: {
    type: String,
    enum: ['full-time', 'part-time', 'contract', 'intern'],
    default: 'full-time'
  },
  joiningDate: { type: Date, required: true },
  confirmationDate: { type: Date },
  resignationDate: { type: Date },
  lastWorkingDate: { type: Date },
  status: {
    type: String,
    enum: ['active', 'on-leave', 'resigned', 'terminated', 'retired'],
    default: 'active',
    index: true
  },
  bankDetails: {
    accountNumber: { type: String },
    bankName: { type: String },
    ifscCode: { type: String },
    accountHolderName: { type: String }
  },
  documents: [{
    type: { type: String },
    number: { type: String },
    expiryDate: { type: Date },
    fileUrl: { type: String }
  }],
  qualifications: [{
    degree: { type: String },
    institution: { type: String },
    year: { type: Number },
    grade: { type: String }
  }],
  experience: [{
    company: { type: String },
    designation: { type: String },
    fromDate: { type: Date },
    toDate: { type: Date },
    description: { type: String }
  }],
  skills: [{ type: String }],
  salary: {
    basic: { type: Number, default: 0 },
    hra: { type: Number, default: 0 },
    conveyance: { type: Number, default: 0 },
    medical: { type: Number, default: 0 },
    special: { type: Number, default: 0 },
    bonus: { type: Number, default: 0 },
    grossSalary: { type: Number, default: 0 },
    deductions: {
      pf: { type: Number, default: 0 },
      esi: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      other: { type: Number, default: 0 }
    },
    netSalary: { type: Number, default: 0 }
  },
  leaveBalance: {
    casual: { type: Number, default: 12 },
    sick: { type: Number, default: 12 },
    earned: { type: Number, default: 15 },
    maternity: { type: Number, default: 0 },
    paternity: { type: Number, default: 0 },
    unpaid: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Virtual for full name
EmployeeSchema.virtual('fullName').get(function(this: IEmployee) {
  return `${this.firstName} ${this.lastName}`;
});

// ============== Department Model ==============
export interface IDepartment extends Document {
  code: string;
  name: string;
  description?: string;
  headEmployeeId?: string;
  parentDepartmentId?: string;
  costCenter?: string;
  budget: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DepartmentSchema: Schema = new Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String },
  headEmployeeId: { type: String },
  parentDepartmentId: { type: String },
  costCenter: { type: String },
  budget: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// ============== Attendance Model ==============
export interface IAttendance extends Document {
  employeeId: string;
  date: Date;
  checkIn?: Date;
  checkOut?: Date;
  status: 'present' | 'absent' | 'half-day' | 'on-leave' | 'holiday' | 'weekend';
  workHours: number;
  overtime: number;
  lateMinutes: number;
  earlyLeaveMinutes: number;
  location?: {
    checkInLocation?: string;
    checkOutLocation?: string;
    latitude?: number;
    longitude?: number;
  };
  remarks?: string;
  approvedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema: Schema = new Schema({
  employeeId: { 
    type: String, 
    required: true, 
    index: true 
  },
  date: { 
    type: Date, 
    required: true, 
    index: true 
  },
  checkIn: { type: Date },
  checkOut: { type: Date },
  status: {
    type: String,
    enum: ['present', 'absent', 'half-day', 'on-leave', 'holiday', 'weekend'],
    default: 'absent'
  },
  workHours: { type: Number, default: 0 },
  overtime: { type: Number, default: 0 },
  lateMinutes: { type: Number, default: 0 },
  earlyLeaveMinutes: { type: Number, default: 0 },
  location: {
    checkInLocation: { type: String },
    checkOutLocation: { type: String },
    latitude: { type: Number },
    longitude: { type: Number }
  },
  remarks: { type: String },
  approvedBy: { type: String }
}, {
  timestamps: true
});

// Compound index for employee and date
AttendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

// ============== Leave Request Model ==============
export interface ILeaveRequest extends Document {
  requestId: string;
  employeeId: string;
  leaveType: 'casual' | 'sick' | 'earned' | 'maternity' | 'paternity' | 'unpaid' | 'comp-off';
  fromDate: Date;
  toDate: Date;
  numberOfDays: number;
  isHalfDay: boolean;
  halfDaySession?: 'first-half' | 'second-half';
  reason: string;
  attachments?: string[];
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  approver?: string;
  approvedBy?: string;
  approvedDate?: Date;
  approverRemarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LeaveRequestSchema: Schema = new Schema({
  requestId: { 
    type: String, 
    required: true, 
    unique: true 
  },
  employeeId: { 
    type: String, 
    required: true, 
    index: true 
  },
  leaveType: {
    type: String,
    enum: ['casual', 'sick', 'earned', 'maternity', 'paternity', 'unpaid', 'comp-off'],
    required: true
  },
  fromDate: { type: Date, required: true },
  toDate: { type: Date, required: true },
  numberOfDays: { type: Number, required: true },
  isHalfDay: { type: Boolean, default: false },
  halfDaySession: {
    type: String,
    enum: ['first-half', 'second-half']
  },
  reason: { type: String, required: true },
  attachments: [{ type: String }],
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending',
    index: true
  },
  approver: { type: String },
  approvedBy: { type: String },
  approvedDate: { type: Date },
  approverRemarks: { type: String }
}, {
  timestamps: true
});

// ============== Payroll Model ==============
export interface IPayroll extends Document {
  payrollId: string;
  employeeId: string;
  month: number;
  year: number;
  payPeriod: {
    startDate: Date;
    endDate: Date;
  };
  workingDays: number;
  presentDays: number;
  leaveDays: number;
  lopDays: number;
  earnings: {
    basic: number;
    hra: number;
    conveyance: number;
    medical: number;
    special: number;
    bonus: number;
    overtime: number;
    incentive: number;
    arrears: number;
    reimbursements: number;
    grossEarnings: number;
  };
  deductions: {
    pf: number;
    esi: number;
    professionalTax: number;
    incomeTax: number;
    loanRecovery: number;
    advanceRecovery: number;
    otherDeductions: number;
    totalDeductions: number;
  };
  netPay: number;
  status: 'draft' | 'calculated' | 'approved' | 'paid' | 'hold';
  paymentDate?: Date;
  paymentMode?: 'bank-transfer' | 'check' | 'cash';
  paymentReference?: string;
  processedBy?: string;
  approvedBy?: string;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PayrollSchema: Schema = new Schema({
  payrollId: { 
    type: String, 
    required: true, 
    unique: true 
  },
  employeeId: { 
    type: String, 
    required: true, 
    index: true 
  },
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  payPeriod: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }
  },
  workingDays: { type: Number, default: 0 },
  presentDays: { type: Number, default: 0 },
  leaveDays: { type: Number, default: 0 },
  lopDays: { type: Number, default: 0 },
  earnings: {
    basic: { type: Number, default: 0 },
    hra: { type: Number, default: 0 },
    conveyance: { type: Number, default: 0 },
    medical: { type: Number, default: 0 },
    special: { type: Number, default: 0 },
    bonus: { type: Number, default: 0 },
    overtime: { type: Number, default: 0 },
    incentive: { type: Number, default: 0 },
    arrears: { type: Number, default: 0 },
    reimbursements: { type: Number, default: 0 },
    grossEarnings: { type: Number, default: 0 }
  },
  deductions: {
    pf: { type: Number, default: 0 },
    esi: { type: Number, default: 0 },
    professionalTax: { type: Number, default: 0 },
    incomeTax: { type: Number, default: 0 },
    loanRecovery: { type: Number, default: 0 },
    advanceRecovery: { type: Number, default: 0 },
    otherDeductions: { type: Number, default: 0 },
    totalDeductions: { type: Number, default: 0 }
  },
  netPay: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['draft', 'calculated', 'approved', 'paid', 'hold'],
    default: 'draft'
  },
  paymentDate: { type: Date },
  paymentMode: {
    type: String,
    enum: ['bank-transfer', 'check', 'cash']
  },
  paymentReference: { type: String },
  processedBy: { type: String },
  approvedBy: { type: String },
  remarks: { type: String }
}, {
  timestamps: true
});

// Compound index for employee, month, year
PayrollSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });

// ============== Holiday Model ==============
export interface IHoliday extends Document {
  date: Date;
  name: string;
  type: 'national' | 'state' | 'company' | 'optional';
  description?: string;
  applicableLocations?: string[];
  isOptional: boolean;
  year: number;
  createdAt: Date;
  updatedAt: Date;
}

const HolidaySchema: Schema = new Schema({
  date: { type: Date, required: true },
  name: { type: String, required: true },
  type: {
    type: String,
    enum: ['national', 'state', 'company', 'optional'],
    default: 'company'
  },
  description: { type: String },
  applicableLocations: [{ type: String }],
  isOptional: { type: Boolean, default: false },
  year: { type: Number, required: true, index: true }
}, {
  timestamps: true
});

// ============== Shift Model ==============
export interface IShift extends Document {
  shiftCode: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  breakDuration: number;
  workingHours: number;
  graceMinutes: number;
  isNightShift: boolean;
  isDefault: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ShiftSchema: Schema = new Schema({
  shiftCode: { type: String, required: true, unique: true },
  shiftName: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  breakDuration: { type: Number, default: 60 },
  workingHours: { type: Number, default: 8 },
  graceMinutes: { type: Number, default: 15 },
  isNightShift: { type: Boolean, default: false },
  isDefault: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// ============== Performance Review Model ==============
export interface IPerformanceReview extends Document {
  reviewId: string;
  employeeId: string;
  reviewPeriod: {
    startDate: Date;
    endDate: Date;
  };
  reviewType: 'annual' | 'quarterly' | 'probation' | 'project-based';
  reviewer: string;
  selfAssessment?: {
    goals: Array<{
      goal: string;
      achievement: string;
      rating: number;
    }>;
    strengths: string[];
    areasOfImprovement: string[];
    overallRating: number;
    comments: string;
  };
  managerAssessment?: {
    goals: Array<{
      goal: string;
      achievement: string;
      rating: number;
    }>;
    strengths: string[];
    areasOfImprovement: string[];
    overallRating: number;
    comments: string;
    recommendations: string;
  };
  finalRating?: number;
  status: 'pending-self' | 'pending-manager' | 'pending-hr' | 'completed';
  hrComments?: string;
  promotionRecommended: boolean;
  salaryRevisionRecommended: boolean;
  completedDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PerformanceReviewSchema: Schema = new Schema({
  reviewId: { type: String, required: true, unique: true },
  employeeId: { type: String, required: true, index: true },
  reviewPeriod: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }
  },
  reviewType: {
    type: String,
    enum: ['annual', 'quarterly', 'probation', 'project-based'],
    required: true
  },
  reviewer: { type: String, required: true },
  selfAssessment: {
    goals: [{
      goal: { type: String },
      achievement: { type: String },
      rating: { type: Number }
    }],
    strengths: [{ type: String }],
    areasOfImprovement: [{ type: String }],
    overallRating: { type: Number },
    comments: { type: String }
  },
  managerAssessment: {
    goals: [{
      goal: { type: String },
      achievement: { type: String },
      rating: { type: Number }
    }],
    strengths: [{ type: String }],
    areasOfImprovement: [{ type: String }],
    overallRating: { type: Number },
    comments: { type: String },
    recommendations: { type: String }
  },
  finalRating: { type: Number },
  status: {
    type: String,
    enum: ['pending-self', 'pending-manager', 'pending-hr', 'completed'],
    default: 'pending-self'
  },
  hrComments: { type: String },
  promotionRecommended: { type: Boolean, default: false },
  salaryRevisionRecommended: { type: Boolean, default: false },
  completedDate: { type: Date }
}, {
  timestamps: true
});

// Export models
export const Employee = mongoose.model<IEmployee>('Employee', EmployeeSchema);
export const Department = mongoose.model<IDepartment>('Department', DepartmentSchema);
export const Attendance = mongoose.model<IAttendance>('Attendance', AttendanceSchema);
export const LeaveRequest = mongoose.model<ILeaveRequest>('LeaveRequest', LeaveRequestSchema);
export const Payroll = mongoose.model<IPayroll>('Payroll', PayrollSchema);
export const Holiday = mongoose.model<IHoliday>('Holiday', HolidaySchema);
export const Shift = mongoose.model<IShift>('Shift', ShiftSchema);
export const PerformanceReview = mongoose.model<IPerformanceReview>('PerformanceReview', PerformanceReviewSchema);
