import { Routes, Route } from 'react-router-dom';
import { PlusIcon } from '@heroicons/react/24/outline';

// Customers List
function CustomersList() {
  const customers = [
    { id: 'CUST001', name: 'XYZ Corporation', email: 'contact@xyz.com', phone: '+91 98765 43210', outstanding: '₹2,50,000', status: 'Active' },
    { id: 'CUST002', name: 'Tech Solutions Pvt Ltd', email: 'info@techsol.in', phone: '+91 87654 32109', outstanding: '₹75,000', status: 'Active' },
    { id: 'CUST003', name: 'Global Industries', email: 'sales@global.com', phone: '+91 76543 21098', outstanding: '₹0', status: 'Active' },
    { id: 'CUST004', name: 'Startup Inc', email: 'hello@startup.io', phone: '+91 65432 10987', outstanding: '₹1,25,000', status: 'Inactive' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">Manage customer relationships</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Customer
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Customer ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Outstanding</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td className="font-medium text-primary-600">{customer.id}</td>
                <td className="font-medium">{customer.name}</td>
                <td>{customer.email}</td>
                <td>{customer.phone}</td>
                <td className={customer.outstanding !== '₹0' ? 'text-warning-500 font-medium' : 'text-success-500'}>
                  {customer.outstanding}
                </td>
                <td>
                  <span className={`badge ${customer.status === 'Active' ? 'badge-success' : 'badge-secondary'}`}>
                    {customer.status}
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

// Sales Orders
function SalesOrdersList() {
  const orders = [
    { id: 'SO-2024-0892', customer: 'XYZ Corp', date: '2024-01-15', amount: '₹1,25,000', status: 'Confirmed' },
    { id: 'SO-2024-0891', customer: 'Tech Solutions', date: '2024-01-14', amount: '₹92,000', status: 'Pending' },
    { id: 'SO-2024-0890', customer: 'Global Industries', date: '2024-01-13', amount: '₹45,500', status: 'Delivered' },
    { id: 'SO-2024-0889', customer: 'Startup Inc', date: '2024-01-12', amount: '₹78,000', status: 'Invoiced' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Sales Orders</h1>
          <p className="page-subtitle">Manage customer orders</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          New Sales Order
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: '892', color: 'text-gray-900' },
          { label: 'Pending', value: '24', color: 'text-warning-500' },
          { label: 'Confirmed', value: '156', color: 'text-primary-500' },
          { label: 'Delivered', value: '712', color: 'text-success-500' },
        ].map((stat) => (
          <div key={stat.label} className="card p-4">
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-sm text-gray-500">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="font-medium text-primary-600">{order.id}</td>
                <td>{order.customer}</td>
                <td>{order.date}</td>
                <td className="font-medium">{order.amount}</td>
                <td>
                  <span className={`badge ${
                    order.status === 'Delivered' || order.status === 'Invoiced' ? 'badge-success' :
                    order.status === 'Confirmed' ? 'badge-primary' :
                    'badge-warning'
                  }`}>
                    {order.status}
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

// Quotations
function QuotationsList() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Quotations</h1>
          <p className="page-subtitle">Create and manage quotations</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          New Quotation
        </button>
      </div>
      <div className="card p-8 text-center">
        <p className="text-gray-500">Quotations will appear here</p>
      </div>
    </div>
  );
}

// Invoices
function InvoicesList() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">Manage sales invoices</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          New Invoice
        </button>
      </div>
      <div className="card p-8 text-center">
        <p className="text-gray-500">Invoices will appear here</p>
      </div>
    </div>
  );
}

export default function Sales() {
  return (
    <Routes>
      <Route index element={<SalesOrdersList />} />
      <Route path="customers" element={<CustomersList />} />
      <Route path="quotations" element={<QuotationsList />} />
      <Route path="orders" element={<SalesOrdersList />} />
      <Route path="invoices" element={<InvoicesList />} />
    </Routes>
  );
}
