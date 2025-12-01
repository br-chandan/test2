import { Routes, Route } from 'react-router-dom';
import { PlusIcon, ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline';

// Chart of Accounts
function ChartOfAccounts() {
  const accounts = [
    { code: '1000', name: 'Cash and Cash Equivalents', type: 'Asset', balance: '₹12,50,000', dr: true },
    { code: '1100', name: 'Accounts Receivable', type: 'Asset', balance: '₹8,75,000', dr: true },
    { code: '1200', name: 'Inventory', type: 'Asset', balance: '₹15,30,000', dr: true },
    { code: '2000', name: 'Accounts Payable', type: 'Liability', balance: '₹6,45,000', dr: false },
    { code: '2100', name: 'GST Payable', type: 'Liability', balance: '₹1,80,000', dr: false },
    { code: '3000', name: 'Equity Capital', type: 'Equity', balance: '₹25,00,000', dr: false },
    { code: '4000', name: 'Sales Revenue', type: 'Revenue', balance: '₹45,60,000', dr: false },
    { code: '5000', name: 'Cost of Goods Sold', type: 'Expense', balance: '₹28,40,000', dr: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Chart of Accounts</h1>
          <p className="page-subtitle">Manage ledger accounts</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Account
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Account Code</th>
              <th>Account Name</th>
              <th>Type</th>
              <th>Balance</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {accounts.map((account) => (
              <tr key={account.code}>
                <td className="font-mono text-primary-600">{account.code}</td>
                <td className="font-medium">{account.name}</td>
                <td>
                  <span className={`badge ${
                    account.type === 'Asset' ? 'badge-primary' :
                    account.type === 'Liability' ? 'badge-warning' :
                    account.type === 'Equity' ? 'badge-secondary' :
                    account.type === 'Revenue' ? 'badge-success' :
                    'badge-error'
                  }`}>
                    {account.type}
                  </span>
                </td>
                <td className="flex items-center gap-1">
                  {account.dr ? (
                    <ArrowUpIcon className="w-4 h-4 text-success-500" />
                  ) : (
                    <ArrowDownIcon className="w-4 h-4 text-primary-500" />
                  )}
                  <span className="font-medium">{account.balance}</span>
                </td>
                <td>
                  <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                    View Ledger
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

// Journal Entries
function JournalEntries() {
  const entries = [
    { id: 'JV-2024-0156', date: '2024-01-15', description: 'Sales Invoice SI-2024-0892', debit: '₹1,25,000', credit: '₹1,25,000', status: 'Posted' },
    { id: 'JV-2024-0155', date: '2024-01-14', description: 'Purchase Payment to Vendor', debit: '₹45,000', credit: '₹45,000', status: 'Posted' },
    { id: 'JV-2024-0154', date: '2024-01-14', description: 'GST Input Adjustment', debit: '₹8,100', credit: '₹8,100', status: 'Draft' },
    { id: 'JV-2024-0153', date: '2024-01-13', description: 'Salary Payment - January', debit: '₹3,20,000', credit: '₹3,20,000', status: 'Posted' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Journal Entries</h1>
          <p className="page-subtitle">Double-entry bookkeeping</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          New Journal Entry
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Voucher No.</th>
              <th>Date</th>
              <th>Description</th>
              <th>Debit</th>
              <th>Credit</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="font-medium text-primary-600">{entry.id}</td>
                <td>{entry.date}</td>
                <td>{entry.description}</td>
                <td className="font-medium text-success-600">{entry.debit}</td>
                <td className="font-medium text-primary-600">{entry.credit}</td>
                <td>
                  <span className={`badge ${entry.status === 'Posted' ? 'badge-success' : 'badge-warning'}`}>
                    {entry.status}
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

// Financial Reports
function FinancialReports() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Financial Reports</h1>
        <p className="page-subtitle">Generate and view financial statements</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          { name: 'Trial Balance', description: 'View debit and credit balances', icon: '⚖️' },
          { name: 'Profit & Loss', description: 'Income and expense statement', icon: '📊' },
          { name: 'Balance Sheet', description: 'Assets, liabilities, and equity', icon: '📋' },
          { name: 'Cash Flow', description: 'Cash inflows and outflows', icon: '💰' },
          { name: 'GST Report', description: 'Tax liability summary', icon: '🧾' },
          { name: 'Aging Report', description: 'Receivables and payables aging', icon: '📅' },
        ].map((report) => (
          <div key={report.name} className="card p-6 hover:shadow-lg transition-shadow cursor-pointer">
            <span className="text-3xl">{report.icon}</span>
            <h3 className="mt-4 font-semibold text-gray-900">{report.name}</h3>
            <p className="text-sm text-gray-500 mt-1">{report.description}</p>
            <button className="mt-4 text-primary-600 text-sm font-medium hover:text-primary-700">
              Generate Report →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// Tax Management
function TaxManagement() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Tax Management</h1>
          <p className="page-subtitle">Configure and manage tax rates</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Tax Rate
        </button>
      </div>
      <div className="card p-8 text-center">
        <p className="text-gray-500">Tax rates and configurations will appear here</p>
      </div>
    </div>
  );
}

export default function Finance() {
  return (
    <Routes>
      <Route index element={<ChartOfAccounts />} />
      <Route path="accounts" element={<ChartOfAccounts />} />
      <Route path="journal" element={<JournalEntries />} />
      <Route path="reports" element={<FinancialReports />} />
      <Route path="tax" element={<TaxManagement />} />
    </Routes>
  );
}
