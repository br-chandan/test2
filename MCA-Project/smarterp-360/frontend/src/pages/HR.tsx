import { Routes, Route } from 'react-router-dom';
import { PlusIcon, UserGroupIcon, CalendarDaysIcon, BanknotesIcon } from '@heroicons/react/24/outline';

// Employees List
function EmployeesList() {
  const employees = [
    { id: 'EMP001', name: 'Rajesh Kumar', department: 'Engineering', designation: 'Senior Developer', email: 'rajesh@smarterp.com', status: 'Active' },
    { id: 'EMP002', name: 'Priya Sharma', department: 'Sales', designation: 'Sales Manager', email: 'priya@smarterp.com', status: 'Active' },
    { id: 'EMP003', name: 'Amit Patel', department: 'Finance', designation: 'Accountant', email: 'amit@smarterp.com', status: 'Active' },
    { id: 'EMP004', name: 'Neha Singh', department: 'HR', designation: 'HR Executive', email: 'neha@smarterp.com', status: 'On Leave' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="page-subtitle">Manage employee records</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Employee
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Employees', value: '156', icon: UserGroupIcon, color: 'text-primary-500' },
          { label: 'Present Today', value: '142', icon: CalendarDaysIcon, color: 'text-success-500' },
          { label: 'On Leave', value: '8', icon: CalendarDaysIcon, color: 'text-warning-500' },
          { label: 'Payroll This Month', value: '₹24.5L', icon: BanknotesIcon, color: 'text-gray-900' },
        ].map((stat) => (
          <div key={stat.label} className="card p-4 flex items-center gap-4">
            <div className={`p-3 rounded-lg bg-gray-50 ${stat.color}`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-sm text-gray-500">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Designation</th>
              <th>Email</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {employees.map((emp) => (
              <tr key={emp.id}>
                <td className="font-medium text-primary-600">{emp.id}</td>
                <td className="font-medium">{emp.name}</td>
                <td>{emp.department}</td>
                <td>{emp.designation}</td>
                <td>{emp.email}</td>
                <td>
                  <span className={`badge ${emp.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>
                    {emp.status}
                  </span>
                </td>
                <td>
                  <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Departments
function DepartmentsList() {
  const departments = [
    { id: 1, name: 'Engineering', head: 'Suresh Menon', employees: 45, budget: '₹85,00,000' },
    { id: 2, name: 'Sales', head: 'Priya Sharma', employees: 28, budget: '₹42,00,000' },
    { id: 3, name: 'Finance', head: 'Amit Patel', employees: 12, budget: '₹28,00,000' },
    { id: 4, name: 'HR', head: 'Neha Singh', employees: 8, budget: '₹15,00,000' },
    { id: 5, name: 'Operations', head: 'Vikram Rao', employees: 35, budget: '₹55,00,000' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Departments</h1>
          <p className="page-subtitle">Organizational structure</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Department
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {departments.map((dept) => (
          <div key={dept.id} className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900">{dept.name}</h3>
            <p className="text-sm text-gray-500 mt-1">Head: {dept.head}</p>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Employees</span>
                <span className="font-medium">{dept.employees}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Annual Budget</span>
                <span className="font-medium">{dept.budget}</span>
              </div>
            </div>
            <button className="mt-4 text-primary-600 text-sm font-medium hover:text-primary-700">
              View Details →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// Attendance
function AttendanceList() {
  const today = new Date().toISOString().split('T')[0];
  const attendance = [
    { id: 'EMP001', name: 'Rajesh Kumar', checkIn: '09:05 AM', checkOut: '06:30 PM', status: 'Present', hours: '9h 25m' },
    { id: 'EMP002', name: 'Priya Sharma', checkIn: '09:00 AM', checkOut: '06:15 PM', status: 'Present', hours: '9h 15m' },
    { id: 'EMP003', name: 'Amit Patel', checkIn: '09:30 AM', checkOut: '-', status: 'Present', hours: '-' },
    { id: 'EMP004', name: 'Neha Singh', checkIn: '-', checkOut: '-', status: 'Leave', hours: '-' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">Track daily attendance - {today}</p>
        </div>
        <input type="date" className="input-field w-auto" defaultValue={today} />
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Name</th>
              <th>Check In</th>
              <th>Check Out</th>
              <th>Working Hours</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {attendance.map((record) => (
              <tr key={record.id}>
                <td className="font-medium text-primary-600">{record.id}</td>
                <td className="font-medium">{record.name}</td>
                <td>{record.checkIn}</td>
                <td>{record.checkOut}</td>
                <td>{record.hours}</td>
                <td>
                  <span className={`badge ${record.status === 'Present' ? 'badge-success' : 'badge-warning'}`}>
                    {record.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Leave Management
function LeaveManagement() {
  const leaves = [
    { id: 'LR001', employee: 'Neha Singh', type: 'Casual Leave', from: '2024-01-15', to: '2024-01-17', days: 3, status: 'Approved' },
    { id: 'LR002', employee: 'Rajesh Kumar', type: 'Sick Leave', from: '2024-01-20', to: '2024-01-20', days: 1, status: 'Pending' },
    { id: 'LR003', employee: 'Priya Sharma', type: 'Privilege Leave', from: '2024-02-01', to: '2024-02-05', days: 5, status: 'Pending' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Leave Management</h1>
          <p className="page-subtitle">Review and approve leave requests</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Employee</th>
              <th>Leave Type</th>
              <th>From</th>
              <th>To</th>
              <th>Days</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {leaves.map((leave) => (
              <tr key={leave.id}>
                <td className="font-medium text-primary-600">{leave.id}</td>
                <td>{leave.employee}</td>
                <td>{leave.type}</td>
                <td>{leave.from}</td>
                <td>{leave.to}</td>
                <td>{leave.days}</td>
                <td>
                  <span className={`badge ${leave.status === 'Approved' ? 'badge-success' : 'badge-warning'}`}>
                    {leave.status}
                  </span>
                </td>
                <td className="space-x-2">
                  {leave.status === 'Pending' && (
                    <>
                      <button className="text-success-600 hover:text-success-700 text-sm font-medium">
                        Approve
                      </button>
                      <button className="text-error-600 hover:text-error-700 text-sm font-medium">
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Payroll
function PayrollList() {
  const payroll = [
    { id: 'EMP001', name: 'Rajesh Kumar', basic: '₹75,000', allowances: '₹25,000', deductions: '₹12,000', net: '₹88,000', status: 'Processed' },
    { id: 'EMP002', name: 'Priya Sharma', basic: '₹65,000', allowances: '₹20,000', deductions: '₹10,200', net: '₹74,800', status: 'Processed' },
    { id: 'EMP003', name: 'Amit Patel', basic: '₹55,000', allowances: '₹15,000', deductions: '₹8,400', net: '₹61,600', status: 'Pending' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Payroll</h1>
          <p className="page-subtitle">Process monthly salaries</p>
        </div>
        <button className="btn-primary">
          Run Payroll
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Name</th>
              <th>Basic</th>
              <th>Allowances</th>
              <th>Deductions</th>
              <th>Net Pay</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payroll.map((record) => (
              <tr key={record.id}>
                <td className="font-medium text-primary-600">{record.id}</td>
                <td className="font-medium">{record.name}</td>
                <td>{record.basic}</td>
                <td className="text-success-600">{record.allowances}</td>
                <td className="text-error-600">{record.deductions}</td>
                <td className="font-bold">{record.net}</td>
                <td>
                  <span className={`badge ${record.status === 'Processed' ? 'badge-success' : 'badge-warning'}`}>
                    {record.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function HR() {
  return (
    <Routes>
      <Route index element={<EmployeesList />} />
      <Route path="employees" element={<EmployeesList />} />
      <Route path="departments" element={<DepartmentsList />} />
      <Route path="attendance" element={<AttendanceList />} />
      <Route path="leaves" element={<LeaveManagement />} />
      <Route path="payroll" element={<PayrollList />} />
    </Routes>
  );
}
