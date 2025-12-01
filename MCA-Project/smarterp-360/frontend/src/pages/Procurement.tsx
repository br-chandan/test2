import { Routes, Route } from 'react-router-dom';
import { PlusIcon, MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline';

// Vendors List
function VendorsList() {
  const vendors = [
    { id: 'VND001', name: 'ABC Supplies Ltd', category: 'Raw Materials', status: 'Active', rating: 4.5, orders: 45 },
    { id: 'VND002', name: 'Global Materials Inc', category: 'Components', status: 'Active', rating: 4.2, orders: 32 },
    { id: 'VND003', name: 'Tech Parts Co', category: 'Electronics', status: 'Inactive', rating: 3.8, orders: 18 },
    { id: 'VND004', name: 'Industrial Goods', category: 'Machinery', status: 'Active', rating: 4.7, orders: 67 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Vendors</h1>
          <p className="page-subtitle">Manage your vendor relationships</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Vendor
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search vendors..."
                className="input pl-10"
              />
            </div>
          </div>
          <select className="input w-auto">
            <option value="">All Categories</option>
            <option value="raw">Raw Materials</option>
            <option value="components">Components</option>
            <option value="electronics">Electronics</option>
          </select>
          <select className="input w-auto">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button className="btn-secondary">
            <FunnelIcon className="w-5 h-5 mr-2" />
            More Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Vendor ID</th>
              <th>Name</th>
              <th>Category</th>
              <th>Status</th>
              <th>Rating</th>
              <th>Orders</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {vendors.map((vendor) => (
              <tr key={vendor.id}>
                <td className="font-medium text-primary-600">{vendor.id}</td>
                <td className="font-medium">{vendor.name}</td>
                <td>{vendor.category}</td>
                <td>
                  <span className={`badge ${vendor.status === 'Active' ? 'badge-success' : 'badge-secondary'}`}>
                    {vendor.status}
                  </span>
                </td>
                <td>
                  <div className="flex items-center gap-1">
                    <span className="text-yellow-400">★</span>
                    {vendor.rating}
                  </div>
                </td>
                <td>{vendor.orders}</td>
                <td>
                  <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                    View Details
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

// Purchase Orders List
function PurchaseOrdersList() {
  const orders = [
    { id: 'PO-2024-0156', vendor: 'ABC Supplies', date: '2024-01-15', amount: '₹45,000', status: 'Pending Approval' },
    { id: 'PO-2024-0155', vendor: 'Global Materials', date: '2024-01-14', amount: '₹78,500', status: 'Approved' },
    { id: 'PO-2024-0154', vendor: 'Tech Parts', date: '2024-01-13', amount: '₹23,200', status: 'Completed' },
    { id: 'PO-2024-0153', vendor: 'Industrial Goods', date: '2024-01-12', amount: '₹1,25,000', status: 'Received' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Purchase Orders</h1>
          <p className="page-subtitle">Track and manage purchase orders</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          New Purchase Order
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: '156', color: 'text-gray-900' },
          { label: 'Pending Approval', value: '12', color: 'text-warning-500' },
          { label: 'In Progress', value: '28', color: 'text-primary-500' },
          { label: 'Completed', value: '116', color: 'text-success-500' },
        ].map((stat) => (
          <div key={stat.label} className="card p-4">
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-sm text-gray-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>PO Number</th>
              <th>Vendor</th>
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
                <td>{order.vendor}</td>
                <td>{order.date}</td>
                <td className="font-medium">{order.amount}</td>
                <td>
                  <span className={`badge ${
                    order.status === 'Completed' || order.status === 'Received' ? 'badge-success' :
                    order.status === 'Approved' ? 'badge-primary' :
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

// GRN (Goods Receipt Note) List
function GRNList() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Goods Receipt Notes</h1>
          <p className="page-subtitle">Record goods received from vendors</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          New GRN
        </button>
      </div>

      <div className="card p-8 text-center">
        <p className="text-gray-500">GRN list will appear here</p>
      </div>
    </div>
  );
}

// Main Procurement Component
export default function Procurement() {
  return (
    <Routes>
      <Route index element={<PurchaseOrdersList />} />
      <Route path="vendors" element={<VendorsList />} />
      <Route path="purchase-orders" element={<PurchaseOrdersList />} />
      <Route path="grn" element={<GRNList />} />
    </Routes>
  );
}
