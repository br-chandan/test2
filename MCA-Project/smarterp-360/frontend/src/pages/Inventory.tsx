import { Routes, Route } from 'react-router-dom';
import { PlusIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

// Items List
function ItemsList() {
  const items = [
    { sku: 'SKU001', name: 'Widget A', category: 'Components', stock: 450, reorderLevel: 100, unit: 'pcs', value: '₹22,500' },
    { sku: 'SKU002', name: 'Raw Material B', category: 'Raw Materials', stock: 85, reorderLevel: 200, unit: 'kg', value: '₹1,70,000' },
    { sku: 'SKU003', name: 'Electronic Part C', category: 'Electronics', stock: 320, reorderLevel: 50, unit: 'pcs', value: '₹48,000' },
    { sku: 'SKU004', name: 'Assembly D', category: 'Finished Goods', stock: 25, reorderLevel: 30, unit: 'units', value: '₹75,000' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Inventory Items</h1>
          <p className="page-subtitle">Manage stock levels and item details</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Item
        </button>
      </div>

      {/* Low Stock Alert */}
      <div className="bg-warning-50 border border-warning-200 rounded-lg p-4 flex items-center gap-3">
        <ExclamationTriangleIcon className="w-6 h-6 text-warning-500" />
        <div>
          <p className="font-medium text-warning-700">Low Stock Alert</p>
          <p className="text-sm text-warning-600">2 items are below their reorder level</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Items', value: '2,450' },
          { label: 'In Stock', value: '2,380' },
          { label: 'Low Stock', value: '15' },
          { label: 'Out of Stock', value: '55' },
        ].map((stat) => (
          <div key={stat.label} className="card p-4">
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-sm text-gray-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Item Name</th>
              <th>Category</th>
              <th>Stock</th>
              <th>Reorder Level</th>
              <th>Unit</th>
              <th>Value</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((item) => (
              <tr key={item.sku}>
                <td className="font-medium text-primary-600">{item.sku}</td>
                <td className="font-medium">{item.name}</td>
                <td>{item.category}</td>
                <td className={item.stock < item.reorderLevel ? 'text-danger-500 font-medium' : ''}>
                  {item.stock}
                </td>
                <td>{item.reorderLevel}</td>
                <td>{item.unit}</td>
                <td>{item.value}</td>
                <td>
                  <span className={`badge ${item.stock >= item.reorderLevel ? 'badge-success' : 'badge-danger'}`}>
                    {item.stock >= item.reorderLevel ? 'In Stock' : 'Low Stock'}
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

// Stock Movement
function StockMovement() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Stock Movement</h1>
          <p className="page-subtitle">Track inventory transactions</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          New Transaction
        </button>
      </div>

      <div className="card p-8 text-center">
        <p className="text-gray-500">Stock movement history will appear here</p>
      </div>
    </div>
  );
}

// Warehouses
function Warehouses() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Warehouses</h1>
          <p className="page-subtitle">Manage warehouse locations</p>
        </div>
        <button className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Warehouse
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { name: 'Main Warehouse', location: 'Mumbai', items: 1500, utilization: 75 },
          { name: 'North Branch', location: 'Delhi', items: 650, utilization: 45 },
          { name: 'South Branch', location: 'Chennai', items: 300, utilization: 30 },
        ].map((warehouse) => (
          <div key={warehouse.name} className="card p-6">
            <h3 className="font-semibold text-lg text-gray-900">{warehouse.name}</h3>
            <p className="text-sm text-gray-500 mb-4">{warehouse.location}</p>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Items</span>
                <span className="font-medium">{warehouse.items}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Utilization</span>
                <span className="font-medium">{warehouse.utilization}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-primary-500 h-2 rounded-full"
                  style={{ width: `${warehouse.utilization}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Inventory() {
  return (
    <Routes>
      <Route index element={<ItemsList />} />
      <Route path="items" element={<ItemsList />} />
      <Route path="movement" element={<StockMovement />} />
      <Route path="warehouses" element={<Warehouses />} />
    </Routes>
  );
}
