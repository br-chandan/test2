import { useState } from 'react';
import { DocumentChartBarIcon, ArrowDownTrayIcon, CalendarDaysIcon } from '@heroicons/react/24/outline';

export default function Reports() {
  const [dateRange, setDateRange] = useState({ from: '2024-01-01', to: '2024-01-31' });

  const reportCategories = [
    {
      title: 'Sales Reports',
      icon: '📊',
      reports: [
        { name: 'Sales Summary', description: 'Overview of sales by period' },
        { name: 'Sales by Customer', description: 'Customer-wise sales analysis' },
        { name: 'Sales by Product', description: 'Product-wise sales breakdown' },
        { name: 'Sales Trend', description: 'Month-over-month comparison' },
      ],
    },
    {
      title: 'Inventory Reports',
      icon: '📦',
      reports: [
        { name: 'Stock Summary', description: 'Current stock levels' },
        { name: 'Stock Valuation', description: 'Inventory value report' },
        { name: 'Reorder Report', description: 'Items below reorder point' },
        { name: 'Stock Movement', description: 'Inward/outward analysis' },
      ],
    },
    {
      title: 'Financial Reports',
      icon: '💰',
      reports: [
        { name: 'Profit & Loss', description: 'Income and expense statement' },
        { name: 'Balance Sheet', description: 'Financial position' },
        { name: 'Cash Flow', description: 'Cash movement analysis' },
        { name: 'GST Summary', description: 'Tax liability report' },
      ],
    },
    {
      title: 'HR Reports',
      icon: '👥',
      reports: [
        { name: 'Employee Directory', description: 'Complete employee list' },
        { name: 'Attendance Report', description: 'Attendance summary' },
        { name: 'Leave Balance', description: 'Employee leave status' },
        { name: 'Payroll Summary', description: 'Salary disbursement' },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Generate and export business reports</p>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="card p-4 flex flex-wrap items-center gap-4">
        <CalendarDaysIcon className="w-5 h-5 text-gray-400" />
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">From:</label>
          <input
            type="date"
            value={dateRange.from}
            onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
            className="input-field w-auto"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">To:</label>
          <input
            type="date"
            value={dateRange.to}
            onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
            className="input-field w-auto"
          />
        </div>
        <div className="flex gap-2 ml-auto">
          <button className="btn-secondary text-sm">This Month</button>
          <button className="btn-secondary text-sm">Last Month</button>
          <button className="btn-secondary text-sm">This Year</button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-2xl font-bold text-primary-600">₹45,60,000</p>
          <p className="text-xs text-success-500 mt-1">↑ 12% from last month</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Total Expenses</p>
          <p className="text-2xl font-bold text-error-600">₹32,40,000</p>
          <p className="text-xs text-error-500 mt-1">↑ 8% from last month</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Net Profit</p>
          <p className="text-2xl font-bold text-success-600">₹13,20,000</p>
          <p className="text-xs text-success-500 mt-1">↑ 24% from last month</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Orders Processed</p>
          <p className="text-2xl font-bold text-gray-900">892</p>
          <p className="text-xs text-success-500 mt-1">↑ 15% from last month</p>
        </div>
      </div>

      {/* Report Categories */}
      <div className="space-y-6">
        {reportCategories.map((category) => (
          <div key={category.title} className="card overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
              <span className="text-xl">{category.icon}</span>
              <h2 className="text-lg font-semibold text-gray-900">{category.title}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
              {category.reports.map((report) => (
                <div key={report.name} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">{report.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">{report.description}</p>
                    </div>
                    <DocumentChartBarIcon className="w-5 h-5 text-gray-400" />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button className="text-primary-600 text-sm font-medium hover:text-primary-700 flex items-center gap-1">
                      <DocumentChartBarIcon className="w-4 h-4" />
                      View
                    </button>
                    <button className="text-gray-600 text-sm font-medium hover:text-gray-700 flex items-center gap-1">
                      <ArrowDownTrayIcon className="w-4 h-4" />
                      Export
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
