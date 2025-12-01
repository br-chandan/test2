import { 
  CubeIcon, 
  ShoppingCartIcon, 
  CurrencyDollarIcon, 
  UsersIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ExclamationTriangleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

// Mock data
const stats = [
  {
    name: 'Total Revenue',
    value: '₹24,50,000',
    change: '+12.5%',
    changeType: 'increase',
    icon: CurrencyDollarIcon,
    color: 'bg-success-50 text-success-700',
    iconColor: 'bg-success-100',
  },
  {
    name: 'Purchase Orders',
    value: '156',
    change: '+8.2%',
    changeType: 'increase',
    icon: ShoppingCartIcon,
    color: 'bg-primary-50 text-primary-700',
    iconColor: 'bg-primary-100',
  },
  {
    name: 'Inventory Items',
    value: '2,450',
    change: '-2.1%',
    changeType: 'decrease',
    icon: CubeIcon,
    color: 'bg-warning-50 text-warning-700',
    iconColor: 'bg-warning-100',
  },
  {
    name: 'Employees',
    value: '124',
    change: '+4',
    changeType: 'increase',
    icon: UsersIcon,
    color: 'bg-purple-50 text-purple-700',
    iconColor: 'bg-purple-100',
  },
];

const salesData = [
  { month: 'Jan', sales: 4000, orders: 240 },
  { month: 'Feb', sales: 3000, orders: 198 },
  { month: 'Mar', sales: 5000, orders: 300 },
  { month: 'Apr', sales: 4500, orders: 278 },
  { month: 'May', sales: 6000, orders: 389 },
  { month: 'Jun', sales: 5500, orders: 349 },
];

const departmentData = [
  { name: 'Sales', value: 35 },
  { name: 'Procurement', value: 25 },
  { name: 'Finance', value: 20 },
  { name: 'HR', value: 20 },
];

const COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#8b5cf6'];

const recentOrders = [
  { id: 'PO-2024-0156', vendor: 'ABC Supplies Ltd', amount: '₹45,000', status: 'Pending', date: '2024-01-15' },
  { id: 'SO-2024-0892', customer: 'XYZ Corp', amount: '₹1,25,000', status: 'Approved', date: '2024-01-14' },
  { id: 'PO-2024-0155', vendor: 'Global Materials', amount: '₹78,500', status: 'Completed', date: '2024-01-14' },
  { id: 'SO-2024-0891', customer: 'Tech Solutions', amount: '₹92,000', status: 'Pending', date: '2024-01-13' },
];

const alerts = [
  { type: 'warning', message: '15 items are below reorder level', time: '2 hours ago' },
  { type: 'info', message: '3 purchase orders pending approval', time: '4 hours ago' },
  { type: 'danger', message: '5 invoices are overdue', time: '1 day ago' },
];

export default function Dashboard() {
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div>
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="stat-card">
            <div className="flex items-center justify-between mb-4">
              <div className={`stat-card-icon ${stat.iconColor}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <span
                className={`flex items-center gap-1 text-sm font-medium ${
                  stat.changeType === 'increase' ? 'text-success-500' : 'text-danger-500'
                }`}
              >
                {stat.changeType === 'increase' ? (
                  <ArrowUpIcon className="w-4 h-4" />
                ) : (
                  <ArrowDownIcon className="w-4 h-4" />
                )}
                {stat.change}
              </span>
            </div>
            <p className="stat-card-value">{stat.value}</p>
            <p className="stat-card-label">{stat.name}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <div className="lg:col-span-2 card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Overview</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  fill="url(#colorSales)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Distribution */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Activity by Module</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={departmentData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {departmentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {departmentData.map((item, index) => (
              <div key={item.name} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: COLORS[index] }}
                />
                <span className="text-sm text-gray-600">{item.name}</span>
                <span className="text-sm font-medium text-gray-900">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 card">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">Recent Orders</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Party</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="font-medium text-primary-600">{order.id}</td>
                    <td>{order.vendor || order.customer}</td>
                    <td className="font-medium">{order.amount}</td>
                    <td>
                      <span
                        className={`badge ${
                          order.status === 'Completed'
                            ? 'badge-success'
                            : order.status === 'Approved'
                            ? 'badge-primary'
                            : 'badge-warning'
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="text-gray-500">{order.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Alerts */}
        <div className="card">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">Alerts & Notifications</h3>
          </div>
          <div className="p-4 space-y-3">
            {alerts.map((alert, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 p-3 rounded-lg ${
                  alert.type === 'warning'
                    ? 'bg-warning-50'
                    : alert.type === 'danger'
                    ? 'bg-danger-50'
                    : 'bg-primary-50'
                }`}
              >
                <ExclamationTriangleIcon
                  className={`w-5 h-5 flex-shrink-0 ${
                    alert.type === 'warning'
                      ? 'text-warning-500'
                      : alert.type === 'danger'
                      ? 'text-danger-500'
                      : 'text-primary-500'
                  }`}
                />
                <div className="flex-1">
                  <p className="text-sm text-gray-900">{alert.message}</p>
                  <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                    <ClockIcon className="w-3 h-3" />
                    {alert.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
