import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import {
  EmployeeService,
  DepartmentService,
  AttendanceService,
  LeaveService,
  PayrollService,
  HolidayService,
  ShiftService
} from './services/hr.service';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3006;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = uuidv4();
  (req as any).requestId = requestId;
  console.log(`[${new Date().toISOString()}] ${requestId} ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'healthy', service: 'hr-service' });
});

// ============== Employee Routes ==============

app.post('/api/employees', async (req: Request, res: Response) => {
  try {
    const employee = await EmployeeService.createEmployee(req.body);
    res.status(201).json({ success: true, data: employee });
  } catch (error: any) {
    console.error('Error creating employee:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/employees', async (req: Request, res: Response) => {
  try {
    const { department, status, employmentType, search, page, limit } = req.query;
    const result = await EmployeeService.getAllEmployees({
      department: department as string,
      status: status as string,
      employmentType: employmentType as string,
      search: search as string,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined
    });
    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/employees/:id', async (req: Request, res: Response) => {
  try {
    const employee = await EmployeeService.getEmployeeById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, error: 'Employee not found' });
    }
    res.json({ success: true, data: employee });
  } catch (error: any) {
    console.error('Error fetching employee:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/employees/:id', async (req: Request, res: Response) => {
  try {
    const employee = await EmployeeService.updateEmployee(req.params.id, req.body);
    if (!employee) {
      return res.status(404).json({ success: false, error: 'Employee not found' });
    }
    res.json({ success: true, data: employee });
  } catch (error: any) {
    console.error('Error updating employee:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/employees/:id/reportees', async (req: Request, res: Response) => {
  try {
    const reportees = await EmployeeService.getReportees(req.params.id);
    res.json({ success: true, data: reportees });
  } catch (error: any) {
    console.error('Error fetching reportees:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Department Routes ==============

app.post('/api/departments', async (req: Request, res: Response) => {
  try {
    const department = await DepartmentService.createDepartment(req.body);
    res.status(201).json({ success: true, data: department });
  } catch (error: any) {
    console.error('Error creating department:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/departments', async (req: Request, res: Response) => {
  try {
    const departments = await DepartmentService.getAllDepartments();
    res.json({ success: true, data: departments });
  } catch (error: any) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/departments/stats', async (req: Request, res: Response) => {
  try {
    const stats = await DepartmentService.getDepartmentStats();
    res.json({ success: true, data: stats });
  } catch (error: any) {
    console.error('Error fetching department stats:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/departments/:code/employees', async (req: Request, res: Response) => {
  try {
    const employees = await EmployeeService.getDepartmentEmployees(req.params.code);
    res.json({ success: true, data: employees });
  } catch (error: any) {
    console.error('Error fetching department employees:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Attendance Routes ==============

app.post('/api/attendance/check-in', async (req: Request, res: Response) => {
  try {
    const { employeeId, location } = req.body;
    const attendance = await AttendanceService.checkIn(employeeId, location);
    res.status(201).json({ success: true, data: attendance, message: 'Checked in successfully' });
  } catch (error: any) {
    console.error('Error checking in:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.post('/api/attendance/check-out', async (req: Request, res: Response) => {
  try {
    const { employeeId, location } = req.body;
    const attendance = await AttendanceService.checkOut(employeeId, location);
    res.json({ success: true, data: attendance, message: 'Checked out successfully' });
  } catch (error: any) {
    console.error('Error checking out:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/attendance/:employeeId', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ success: false, error: 'startDate and endDate are required' });
    }
    const attendance = await AttendanceService.getAttendance(
      req.params.employeeId,
      new Date(startDate as string),
      new Date(endDate as string)
    );
    res.json({ success: true, data: attendance });
  } catch (error: any) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/attendance/:employeeId/summary', async (req: Request, res: Response) => {
  try {
    const { month, year } = req.query;
    if (!month || !year) {
      return res.status(400).json({ success: false, error: 'month and year are required' });
    }
    const summary = await AttendanceService.getAttendanceSummary(
      req.params.employeeId,
      parseInt(month as string),
      parseInt(year as string)
    );
    res.json({ success: true, data: summary });
  } catch (error: any) {
    console.error('Error fetching attendance summary:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/attendance/date/:date', async (req: Request, res: Response) => {
  try {
    const { department } = req.query;
    const attendance = await AttendanceService.getAttendanceByDate(
      new Date(req.params.date),
      department as string
    );
    res.json({ success: true, data: attendance });
  } catch (error: any) {
    console.error('Error fetching attendance by date:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Leave Routes ==============

app.post('/api/leaves', async (req: Request, res: Response) => {
  try {
    const leave = await LeaveService.applyLeave({
      ...req.body,
      fromDate: new Date(req.body.fromDate),
      toDate: new Date(req.body.toDate)
    });
    res.status(201).json({ success: true, data: leave });
  } catch (error: any) {
    console.error('Error applying leave:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/leaves', async (req: Request, res: Response) => {
  try {
    const { employeeId, status, leaveType, fromDate, toDate, approver } = req.query;
    const leaves = await LeaveService.getLeaveRequests({
      employeeId: employeeId as string,
      status: status as string,
      leaveType: leaveType as string,
      fromDate: fromDate ? new Date(fromDate as string) : undefined,
      toDate: toDate ? new Date(toDate as string) : undefined,
      approver: approver as string
    });
    res.json({ success: true, data: leaves });
  } catch (error: any) {
    console.error('Error fetching leaves:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/leaves/balance/:employeeId', async (req: Request, res: Response) => {
  try {
    const balance = await LeaveService.getLeaveBalance(req.params.employeeId);
    res.json({ success: true, data: balance });
  } catch (error: any) {
    console.error('Error fetching leave balance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/leaves/:requestId/approve', async (req: Request, res: Response) => {
  try {
    const { approvedBy, remarks } = req.body;
    const leave = await LeaveService.approveLeave(req.params.requestId, approvedBy, remarks);
    res.json({ success: true, data: leave, message: 'Leave approved' });
  } catch (error: any) {
    console.error('Error approving leave:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.post('/api/leaves/:requestId/reject', async (req: Request, res: Response) => {
  try {
    const { rejectedBy, remarks } = req.body;
    const leave = await LeaveService.rejectLeave(req.params.requestId, rejectedBy, remarks);
    res.json({ success: true, data: leave, message: 'Leave rejected' });
  } catch (error: any) {
    console.error('Error rejecting leave:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.post('/api/leaves/:requestId/cancel', async (req: Request, res: Response) => {
  try {
    const leave = await LeaveService.cancelLeave(req.params.requestId);
    res.json({ success: true, data: leave, message: 'Leave cancelled' });
  } catch (error: any) {
    console.error('Error cancelling leave:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ============== Payroll Routes ==============

app.post('/api/payroll/calculate', async (req: Request, res: Response) => {
  try {
    const { employeeId, month, year } = req.body;
    const payroll = await PayrollService.calculatePayroll(employeeId, month, year);
    res.status(201).json({ success: true, data: payroll });
  } catch (error: any) {
    console.error('Error calculating payroll:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.post('/api/payroll/bulk-calculate', async (req: Request, res: Response) => {
  try {
    const { month, year, department } = req.body;
    const result = await PayrollService.bulkCalculatePayroll(month, year, department);
    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error bulk calculating payroll:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/payroll', async (req: Request, res: Response) => {
  try {
    const { month, year, status } = req.query;
    if (!month || !year) {
      return res.status(400).json({ success: false, error: 'month and year are required' });
    }
    const payrolls = await PayrollService.getPayrollByMonth(
      parseInt(month as string),
      parseInt(year as string),
      status as string
    );
    res.json({ success: true, data: payrolls });
  } catch (error: any) {
    console.error('Error fetching payrolls:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/payroll/employee/:employeeId', async (req: Request, res: Response) => {
  try {
    const { year } = req.query;
    const payrolls = await PayrollService.getPayrollHistory(
      req.params.employeeId,
      year ? parseInt(year as string) : undefined
    );
    res.json({ success: true, data: payrolls });
  } catch (error: any) {
    console.error('Error fetching payroll history:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/payroll/:payrollId/approve', async (req: Request, res: Response) => {
  try {
    const { approvedBy } = req.body;
    const payroll = await PayrollService.approvePayroll(req.params.payrollId, approvedBy);
    res.json({ success: true, data: payroll, message: 'Payroll approved' });
  } catch (error: any) {
    console.error('Error approving payroll:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.post('/api/payroll/:payrollId/process-payment', async (req: Request, res: Response) => {
  try {
    const { paymentMode, paymentReference } = req.body;
    const payroll = await PayrollService.processPayment(req.params.payrollId, paymentMode, paymentReference);
    res.json({ success: true, data: payroll, message: 'Payment processed' });
  } catch (error: any) {
    console.error('Error processing payment:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ============== Holiday Routes ==============

app.post('/api/holidays', async (req: Request, res: Response) => {
  try {
    const holiday = await HolidayService.createHoliday({
      ...req.body,
      date: new Date(req.body.date)
    });
    res.status(201).json({ success: true, data: holiday });
  } catch (error: any) {
    console.error('Error creating holiday:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/holidays', async (req: Request, res: Response) => {
  try {
    const { year, type } = req.query;
    const holidays = await HolidayService.getHolidays(
      year ? parseInt(year as string) : new Date().getFullYear(),
      type as string
    );
    res.json({ success: true, data: holidays });
  } catch (error: any) {
    console.error('Error fetching holidays:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Shift Routes ==============

app.post('/api/shifts', async (req: Request, res: Response) => {
  try {
    const shift = await ShiftService.createShift(req.body);
    res.status(201).json({ success: true, data: shift });
  } catch (error: any) {
    console.error('Error creating shift:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/shifts', async (req: Request, res: Response) => {
  try {
    const shifts = await ShiftService.getShifts();
    res.json({ success: true, data: shifts });
  } catch (error: any) {
    console.error('Error fetching shifts:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// Start server
const startServer = async () => {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/smarterp_hr';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`HR service running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
