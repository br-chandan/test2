import {
  Employee, IEmployee,
  Department, IDepartment,
  Attendance, IAttendance,
  LeaveRequest, ILeaveRequest,
  Payroll, IPayroll,
  Holiday,
  Shift
} from '../models/hr.model';
import { differenceInBusinessDays, eachDayOfInterval, isWeekend, format, parse, differenceInMinutes } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';

// ============== Employee Service ==============

export class EmployeeService {
  static async generateEmployeeId(): Promise<string> {
    const year = new Date().getFullYear().toString().slice(-2);
    const count = await Employee.countDocuments();
    return `EMP${year}${String(count + 1).padStart(5, '0')}`;
  }

  static async createEmployee(input: Partial<IEmployee>): Promise<IEmployee> {
    const employeeId = await this.generateEmployeeId();
    
    // Calculate salary components if basic is provided
    if (input.salary?.basic) {
      const basic = input.salary.basic;
      input.salary = {
        basic,
        hra: input.salary.hra || basic * 0.4,
        conveyance: input.salary.conveyance || 1600,
        medical: input.salary.medical || 1250,
        special: input.salary.special || basic * 0.2,
        bonus: input.salary.bonus || 0,
        grossSalary: 0,
        deductions: {
          pf: basic * 0.12,
          esi: basic <= 21000 ? basic * 0.0075 : 0,
          tax: input.salary.deductions?.tax || 0,
          other: input.salary.deductions?.other || 0
        },
        netSalary: 0
      };
      
      // Calculate gross and net
      input.salary.grossSalary = 
        input.salary.basic + 
        input.salary.hra + 
        input.salary.conveyance + 
        input.salary.medical + 
        input.salary.special + 
        input.salary.bonus;
      
      input.salary.deductions.pf = input.salary.basic * 0.12;
      const totalDeductions = 
        input.salary.deductions.pf + 
        input.salary.deductions.esi + 
        input.salary.deductions.tax + 
        input.salary.deductions.other;
      
      input.salary.netSalary = input.salary.grossSalary - totalDeductions;
    }

    // Set default leave balance based on gender
    if (!input.leaveBalance) {
      input.leaveBalance = {
        casual: 12,
        sick: 12,
        earned: 15,
        maternity: input.gender === 'female' ? 180 : 0,
        paternity: input.gender === 'male' ? 15 : 0,
        unpaid: 0
      };
    }

    const employee = new Employee({
      ...input,
      employeeId
    });

    return employee.save();
  }

  static async getEmployeeById(id: string): Promise<IEmployee | null> {
    return Employee.findOne({ employeeId: id });
  }

  static async getEmployeeByEmail(email: string): Promise<IEmployee | null> {
    return Employee.findOne({ email });
  }

  static async getAllEmployees(filters?: {
    department?: string;
    status?: string;
    employmentType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ employees: IEmployee[]; total: number; page: number; pages: number }> {
    const query: any = {};
    
    if (filters?.department) query.department = filters.department;
    if (filters?.status) query.status = filters.status;
    if (filters?.employmentType) query.employmentType = filters.employmentType;
    if (filters?.search) {
      query.$or = [
        { firstName: new RegExp(filters.search, 'i') },
        { lastName: new RegExp(filters.search, 'i') },
        { email: new RegExp(filters.search, 'i') },
        { employeeId: new RegExp(filters.search, 'i') }
      ];
    }

    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    const [employees, total] = await Promise.all([
      Employee.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Employee.countDocuments(query)
    ]);

    return {
      employees,
      total,
      page,
      pages: Math.ceil(total / limit)
    };
  }

  static async updateEmployee(id: string, updates: Partial<IEmployee>): Promise<IEmployee | null> {
    return Employee.findOneAndUpdate(
      { employeeId: id },
      { $set: updates },
      { new: true }
    );
  }

  static async getReportees(managerId: string): Promise<IEmployee[]> {
    return Employee.find({ reportingTo: managerId, status: 'active' });
  }

  static async getDepartmentEmployees(department: string): Promise<IEmployee[]> {
    return Employee.find({ department, status: 'active' });
  }
}

// ============== Department Service ==============

export class DepartmentService {
  static async createDepartment(input: Partial<IDepartment>): Promise<IDepartment> {
    const department = new Department(input);
    return department.save();
  }

  static async getDepartmentByCode(code: string): Promise<IDepartment | null> {
    return Department.findOne({ code });
  }

  static async getAllDepartments(): Promise<IDepartment[]> {
    return Department.find({ isActive: true }).sort({ name: 1 });
  }

  static async getDepartmentStats(): Promise<any[]> {
    return Employee.aggregate([
      { $match: { status: 'active' } },
      { $group: { 
        _id: '$department', 
        count: { $sum: 1 },
        avgSalary: { $avg: '$salary.netSalary' }
      }},
      { $sort: { count: -1 } }
    ]);
  }
}

// ============== Attendance Service ==============

export class AttendanceService {
  static async checkIn(employeeId: string, location?: string): Promise<IAttendance> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if already checked in
    const existing = await Attendance.findOne({ employeeId, date: today });
    if (existing?.checkIn) {
      throw new Error('Already checked in for today');
    }

    const checkInTime = new Date();
    
    // Get shift timings (assuming default shift)
    const shift = await Shift.findOne({ isDefault: true });
    let lateMinutes = 0;
    
    if (shift) {
      const [hours, minutes] = shift.startTime.split(':').map(Number);
      const shiftStart = new Date();
      shiftStart.setHours(hours, minutes + shift.graceMinutes, 0, 0);
      
      if (checkInTime > shiftStart) {
        lateMinutes = differenceInMinutes(checkInTime, shiftStart);
      }
    }

    if (existing) {
      existing.checkIn = checkInTime;
      existing.status = 'present';
      existing.lateMinutes = lateMinutes;
      if (location) {
        existing.location = { checkInLocation: location };
      }
      return existing.save();
    }

    const attendance = new Attendance({
      employeeId,
      date: today,
      checkIn: checkInTime,
      status: 'present',
      lateMinutes,
      location: location ? { checkInLocation: location } : undefined
    });

    return attendance.save();
  }

  static async checkOut(employeeId: string, location?: string): Promise<IAttendance> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await Attendance.findOne({ employeeId, date: today });
    if (!attendance) {
      throw new Error('No check-in record found for today');
    }
    if (attendance.checkOut) {
      throw new Error('Already checked out for today');
    }

    const checkOutTime = new Date();
    attendance.checkOut = checkOutTime;

    // Calculate work hours
    if (attendance.checkIn) {
      const workMinutes = differenceInMinutes(checkOutTime, attendance.checkIn);
      attendance.workHours = Math.round((workMinutes / 60) * 100) / 100;

      // Check for overtime (assuming 8 hour standard)
      if (attendance.workHours > 8) {
        attendance.overtime = attendance.workHours - 8;
      }

      // Check for half-day
      if (attendance.workHours < 4) {
        attendance.status = 'half-day';
      }
    }

    if (location) {
      attendance.location = {
        ...attendance.location,
        checkOutLocation: location
      };
    }

    return attendance.save();
  }

  static async getAttendance(employeeId: string, startDate: Date, endDate: Date): Promise<IAttendance[]> {
    return Attendance.find({
      employeeId,
      date: { $gte: startDate, $lte: endDate }
    }).sort({ date: 1 });
  }

  static async getAttendanceByDate(date: Date, department?: string): Promise<IAttendance[]> {
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    let employeeIds: string[] | undefined;
    if (department) {
      const employees = await Employee.find({ department, status: 'active' });
      employeeIds = employees.map(e => e.employeeId);
    }

    const query: any = { date: targetDate };
    if (employeeIds) {
      query.employeeId = { $in: employeeIds };
    }

    return Attendance.find(query);
  }

  static async getAttendanceSummary(employeeId: string, month: number, year: number): Promise<any> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const attendance = await this.getAttendance(employeeId, startDate, endDate);
    const holidays = await Holiday.find({
      date: { $gte: startDate, $lte: endDate }
    });

    const summary = {
      month,
      year,
      totalDays: endDate.getDate(),
      presentDays: 0,
      absentDays: 0,
      halfDays: 0,
      leaveDays: 0,
      holidays: holidays.length,
      weekends: 0,
      totalWorkHours: 0,
      totalOvertime: 0,
      totalLateMinutes: 0
    };

    // Count weekends
    const allDays = eachDayOfInterval({ start: startDate, end: endDate });
    summary.weekends = allDays.filter(d => isWeekend(d)).length;

    for (const record of attendance) {
      switch (record.status) {
        case 'present':
          summary.presentDays++;
          break;
        case 'absent':
          summary.absentDays++;
          break;
        case 'half-day':
          summary.halfDays++;
          break;
        case 'on-leave':
          summary.leaveDays++;
          break;
      }
      summary.totalWorkHours += record.workHours || 0;
      summary.totalOvertime += record.overtime || 0;
      summary.totalLateMinutes += record.lateMinutes || 0;
    }

    return summary;
  }
}

// ============== Leave Service ==============

export class LeaveService {
  static async generateLeaveRequestId(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await LeaveRequest.countDocuments({
      createdAt: { $gte: new Date(year, 0, 1) }
    });
    return `LV${year}${String(count + 1).padStart(6, '0')}`;
  }

  static calculateLeaveDays(fromDate: Date, toDate: Date, isHalfDay: boolean): number {
    if (isHalfDay) return 0.5;
    
    let days = 0;
    const current = new Date(fromDate);
    while (current <= toDate) {
      if (!isWeekend(current)) {
        days++;
      }
      current.setDate(current.getDate() + 1);
    }
    return days;
  }

  static async applyLeave(input: {
    employeeId: string;
    leaveType: 'casual' | 'sick' | 'earned' | 'maternity' | 'paternity' | 'unpaid' | 'comp-off';
    fromDate: Date;
    toDate: Date;
    isHalfDay: boolean;
    halfDaySession?: 'first-half' | 'second-half';
    reason: string;
    attachments?: string[];
  }): Promise<ILeaveRequest> {
    const employee = await Employee.findOne({ employeeId: input.employeeId });
    if (!employee) {
      throw new Error('Employee not found');
    }

    const numberOfDays = this.calculateLeaveDays(input.fromDate, input.toDate, input.isHalfDay);

    // Check leave balance (except for unpaid leave)
    if (input.leaveType !== 'unpaid') {
      const balance = employee.leaveBalance[input.leaveType] || 0;
      if (balance < numberOfDays) {
        throw new Error(`Insufficient ${input.leaveType} leave balance. Available: ${balance}, Requested: ${numberOfDays}`);
      }
    }

    // Check for overlapping leaves
    const overlap = await LeaveRequest.findOne({
      employeeId: input.employeeId,
      status: { $in: ['pending', 'approved'] },
      $or: [
        { fromDate: { $lte: input.toDate }, toDate: { $gte: input.fromDate } }
      ]
    });

    if (overlap) {
      throw new Error('Leave request overlaps with existing leave');
    }

    const requestId = await this.generateLeaveRequestId();
    const leaveRequest = new LeaveRequest({
      ...input,
      requestId,
      numberOfDays,
      approver: employee.reportingTo
    });

    return leaveRequest.save();
  }

  static async approveLeave(requestId: string, approvedBy: string, remarks?: string): Promise<ILeaveRequest> {
    const request = await LeaveRequest.findOne({ requestId });
    if (!request) {
      throw new Error('Leave request not found');
    }
    if (request.status !== 'pending') {
      throw new Error('Leave request is not pending');
    }

    // Deduct from leave balance
    const employee = await Employee.findOne({ employeeId: request.employeeId });
    if (employee && request.leaveType !== 'unpaid') {
      const currentBalance = employee.leaveBalance[request.leaveType] || 0;
      await Employee.updateOne(
        { employeeId: request.employeeId },
        { $set: { [`leaveBalance.${request.leaveType}`]: currentBalance - request.numberOfDays } }
      );
    }

    // Mark attendance as on-leave
    const dates = eachDayOfInterval({ start: request.fromDate, end: request.toDate });
    for (const date of dates) {
      if (!isWeekend(date)) {
        await Attendance.updateOne(
          { employeeId: request.employeeId, date },
          { 
            $set: { 
              status: 'on-leave',
              remarks: `${request.leaveType} leave - ${request.requestId}`
            }
          },
          { upsert: true }
        );
      }
    }

    request.status = 'approved';
    request.approvedBy = approvedBy;
    request.approvedDate = new Date();
    request.approverRemarks = remarks;

    return request.save();
  }

  static async rejectLeave(requestId: string, rejectedBy: string, remarks: string): Promise<ILeaveRequest> {
    const request = await LeaveRequest.findOne({ requestId });
    if (!request) {
      throw new Error('Leave request not found');
    }
    if (request.status !== 'pending') {
      throw new Error('Leave request is not pending');
    }

    request.status = 'rejected';
    request.approvedBy = rejectedBy;
    request.approvedDate = new Date();
    request.approverRemarks = remarks;

    return request.save();
  }

  static async cancelLeave(requestId: string): Promise<ILeaveRequest> {
    const request = await LeaveRequest.findOne({ requestId });
    if (!request) {
      throw new Error('Leave request not found');
    }
    if (request.status !== 'pending' && request.status !== 'approved') {
      throw new Error('Cannot cancel this leave request');
    }

    // Restore leave balance if already approved
    if (request.status === 'approved' && request.leaveType !== 'unpaid') {
      const employee = await Employee.findOne({ employeeId: request.employeeId });
      if (employee) {
        const currentBalance = employee.leaveBalance[request.leaveType] || 0;
        await Employee.updateOne(
          { employeeId: request.employeeId },
          { $set: { [`leaveBalance.${request.leaveType}`]: currentBalance + request.numberOfDays } }
        );
      }
    }

    request.status = 'cancelled';
    return request.save();
  }

  static async getLeaveRequests(filters: {
    employeeId?: string;
    status?: string;
    leaveType?: string;
    fromDate?: Date;
    toDate?: Date;
    approver?: string;
  }): Promise<ILeaveRequest[]> {
    const query: any = {};
    
    if (filters.employeeId) query.employeeId = filters.employeeId;
    if (filters.status) query.status = filters.status;
    if (filters.leaveType) query.leaveType = filters.leaveType;
    if (filters.approver) query.approver = filters.approver;
    if (filters.fromDate && filters.toDate) {
      query.$or = [
        { fromDate: { $gte: filters.fromDate, $lte: filters.toDate } },
        { toDate: { $gte: filters.fromDate, $lte: filters.toDate } }
      ];
    }

    return LeaveRequest.find(query).sort({ createdAt: -1 });
  }

  static async getLeaveBalance(employeeId: string): Promise<any> {
    const employee = await Employee.findOne({ employeeId });
    if (!employee) {
      throw new Error('Employee not found');
    }
    return employee.leaveBalance;
  }
}

// ============== Payroll Service ==============

export class PayrollService {
  static async generatePayrollId(): Promise<string> {
    const date = new Date();
    const prefix = `PAY${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
    const count = await Payroll.countDocuments({
      payrollId: new RegExp(`^${prefix}`)
    });
    return `${prefix}${String(count + 1).padStart(5, '0')}`;
  }

  static async calculatePayroll(employeeId: string, month: number, year: number): Promise<IPayroll> {
    const employee = await Employee.findOne({ employeeId });
    if (!employee) {
      throw new Error('Employee not found');
    }

    // Check if payroll already exists
    const existing = await Payroll.findOne({ employeeId, month, year });
    if (existing && existing.status !== 'draft') {
      throw new Error('Payroll already processed for this month');
    }

    // Get attendance summary
    const attendanceSummary = await AttendanceService.getAttendanceSummary(employeeId, month, year);

    // Calculate working days (excluding weekends and holidays)
    const totalWorkingDays = attendanceSummary.totalDays - attendanceSummary.weekends - attendanceSummary.holidays;
    const lopDays = Math.max(0, totalWorkingDays - attendanceSummary.presentDays - attendanceSummary.leaveDays - (attendanceSummary.halfDays * 0.5));

    // Calculate earnings (pro-rated for LOP)
    const dailyRate = employee.salary.grossSalary / totalWorkingDays;
    const lopDeduction = dailyRate * lopDays;

    const earnings = {
      basic: employee.salary.basic * ((totalWorkingDays - lopDays) / totalWorkingDays),
      hra: employee.salary.hra * ((totalWorkingDays - lopDays) / totalWorkingDays),
      conveyance: employee.salary.conveyance,
      medical: employee.salary.medical,
      special: employee.salary.special * ((totalWorkingDays - lopDays) / totalWorkingDays),
      bonus: employee.salary.bonus,
      overtime: attendanceSummary.totalOvertime * (employee.salary.basic / (totalWorkingDays * 8)) * 1.5,
      incentive: 0,
      arrears: 0,
      reimbursements: 0,
      grossEarnings: 0
    };

    earnings.grossEarnings = 
      earnings.basic + 
      earnings.hra + 
      earnings.conveyance + 
      earnings.medical + 
      earnings.special + 
      earnings.bonus + 
      earnings.overtime;

    // Calculate deductions
    const deductions = {
      pf: earnings.basic * 0.12,
      esi: earnings.basic <= 21000 ? earnings.grossEarnings * 0.0075 : 0,
      professionalTax: earnings.grossEarnings >= 15000 ? 200 : (earnings.grossEarnings >= 10000 ? 150 : 0),
      incomeTax: employee.salary.deductions.tax / 12, // Monthly TDS
      loanRecovery: 0,
      advanceRecovery: 0,
      otherDeductions: 0,
      totalDeductions: 0
    };

    deductions.totalDeductions = 
      deductions.pf + 
      deductions.esi + 
      deductions.professionalTax + 
      deductions.incomeTax + 
      deductions.loanRecovery + 
      deductions.advanceRecovery + 
      deductions.otherDeductions;

    const netPay = earnings.grossEarnings - deductions.totalDeductions;

    const payrollId = existing?.payrollId || await this.generatePayrollId();
    const payPeriod = {
      startDate: new Date(year, month - 1, 1),
      endDate: new Date(year, month, 0)
    };

    if (existing) {
      existing.payPeriod = payPeriod;
      existing.workingDays = totalWorkingDays;
      existing.presentDays = attendanceSummary.presentDays;
      existing.leaveDays = attendanceSummary.leaveDays;
      existing.lopDays = lopDays;
      existing.earnings = earnings;
      existing.deductions = deductions;
      existing.netPay = Math.round(netPay * 100) / 100;
      existing.status = 'calculated';
      return existing.save();
    }

    const payroll = new Payroll({
      payrollId,
      employeeId,
      month,
      year,
      payPeriod,
      workingDays: totalWorkingDays,
      presentDays: attendanceSummary.presentDays,
      leaveDays: attendanceSummary.leaveDays,
      lopDays,
      earnings,
      deductions,
      netPay: Math.round(netPay * 100) / 100,
      status: 'calculated'
    });

    return payroll.save();
  }

  static async approvePayroll(payrollId: string, approvedBy: string): Promise<IPayroll> {
    const payroll = await Payroll.findOne({ payrollId });
    if (!payroll) {
      throw new Error('Payroll not found');
    }
    if (payroll.status !== 'calculated') {
      throw new Error('Payroll is not in calculated status');
    }

    payroll.status = 'approved';
    payroll.approvedBy = approvedBy;
    return payroll.save();
  }

  static async processPayment(payrollId: string, paymentMode: 'bank-transfer' | 'check' | 'cash', paymentReference: string): Promise<IPayroll> {
    const payroll = await Payroll.findOne({ payrollId });
    if (!payroll) {
      throw new Error('Payroll not found');
    }
    if (payroll.status !== 'approved') {
      throw new Error('Payroll is not approved');
    }

    payroll.status = 'paid';
    payroll.paymentDate = new Date();
    payroll.paymentMode = paymentMode;
    payroll.paymentReference = paymentReference;
    return payroll.save();
  }

  static async getPayrollHistory(employeeId: string, year?: number): Promise<IPayroll[]> {
    const query: any = { employeeId };
    if (year) query.year = year;
    return Payroll.find(query).sort({ year: -1, month: -1 });
  }

  static async getPayrollByMonth(month: number, year: number, status?: string): Promise<IPayroll[]> {
    const query: any = { month, year };
    if (status) query.status = status;
    return Payroll.find(query);
  }

  static async bulkCalculatePayroll(month: number, year: number, department?: string): Promise<{ success: number; failed: number; errors: any[] }> {
    const query: any = { status: 'active' };
    if (department) query.department = department;

    const employees = await Employee.find(query);
    const results = { success: 0, failed: 0, errors: [] as any[] };

    for (const employee of employees) {
      try {
        await this.calculatePayroll(employee.employeeId, month, year);
        results.success++;
      } catch (error: any) {
        results.failed++;
        results.errors.push({
          employeeId: employee.employeeId,
          error: error.message
        });
      }
    }

    return results;
  }
}

// ============== Holiday Service ==============

export class HolidayService {
  static async createHoliday(input: {
    date: Date;
    name: string;
    type: 'national' | 'state' | 'company' | 'optional';
    description?: string;
    applicableLocations?: string[];
    isOptional?: boolean;
  }): Promise<any> {
    const year = new Date(input.date).getFullYear();
    const holiday = new Holiday({
      ...input,
      year,
      isOptional: input.isOptional || input.type === 'optional'
    });
    return holiday.save();
  }

  static async getHolidays(year: number, type?: string): Promise<any[]> {
    const query: any = { year };
    if (type) query.type = type;
    return Holiday.find(query).sort({ date: 1 });
  }
}

// ============== Shift Service ==============

export class ShiftService {
  static async createShift(input: {
    shiftCode: string;
    shiftName: string;
    startTime: string;
    endTime: string;
    breakDuration?: number;
    workingHours?: number;
    graceMinutes?: number;
    isNightShift?: boolean;
    isDefault?: boolean;
  }): Promise<any> {
    // If this is default, unset other defaults
    if (input.isDefault) {
      await Shift.updateMany({}, { $set: { isDefault: false } });
    }
    
    const shift = new Shift(input);
    return shift.save();
  }

  static async getShifts(): Promise<any[]> {
    return Shift.find({ isActive: true });
  }

  static async getDefaultShift(): Promise<any> {
    return Shift.findOne({ isDefault: true, isActive: true });
  }
}
