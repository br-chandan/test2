// MongoDB initialization script
// Creates databases and initial collections for SmartERP 360

// Switch to admin database for authentication
db = db.getSiblingDB('admin');

// Create databases and users for each service
const databases = [
  { name: 'smarterp_auth', collections: ['users', 'sessions', 'tokens'] },
  { name: 'smarterp_procurement', collections: ['vendors', 'purchase_orders', 'grn'] },
  { name: 'smarterp_inventory', collections: ['items', 'stock_movements', 'warehouses'] },
  { name: 'smarterp_sales', collections: ['customers', 'sales_orders', 'invoices', 'quotations'] },
  { name: 'smarterp_hr', collections: ['employees', 'departments', 'attendance', 'leaves', 'payroll'] },
  { name: 'smarterp_ai', collections: ['query_logs', 'predictions', 'anomalies'] },
];

databases.forEach(database => {
  print(`Creating database: ${database.name}`);
  db = db.getSiblingDB(database.name);
  
  // Create collections
  database.collections.forEach(collection => {
    db.createCollection(collection);
    print(`  Created collection: ${collection}`);
  });
});

// Create indexes for better query performance
print('\nCreating indexes...');

// Auth service indexes
db = db.getSiblingDB('smarterp_auth');
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ employeeId: 1 }, { unique: true, sparse: true });
db.tokens.createIndex({ userId: 1 });
db.tokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Procurement service indexes
db = db.getSiblingDB('smarterp_procurement');
db.vendors.createIndex({ code: 1 }, { unique: true });
db.vendors.createIndex({ email: 1 });
db.purchase_orders.createIndex({ poNumber: 1 }, { unique: true });
db.purchase_orders.createIndex({ vendorId: 1 });
db.purchase_orders.createIndex({ status: 1 });
db.grn.createIndex({ grnNumber: 1 }, { unique: true });
db.grn.createIndex({ purchaseOrderId: 1 });

// Inventory service indexes
db = db.getSiblingDB('smarterp_inventory');
db.items.createIndex({ sku: 1 }, { unique: true });
db.items.createIndex({ category: 1 });
db.items.createIndex({ warehouseId: 1 });
db.stock_movements.createIndex({ itemId: 1 });
db.stock_movements.createIndex({ createdAt: -1 });
db.warehouses.createIndex({ code: 1 }, { unique: true });

// Sales service indexes
db = db.getSiblingDB('smarterp_sales');
db.customers.createIndex({ code: 1 }, { unique: true });
db.customers.createIndex({ email: 1 });
db.sales_orders.createIndex({ orderNumber: 1 }, { unique: true });
db.sales_orders.createIndex({ customerId: 1 });
db.sales_orders.createIndex({ status: 1 });
db.invoices.createIndex({ invoiceNumber: 1 }, { unique: true });
db.invoices.createIndex({ customerId: 1 });

// HR service indexes
db = db.getSiblingDB('smarterp_hr');
db.employees.createIndex({ employeeId: 1 }, { unique: true });
db.employees.createIndex({ email: 1 }, { unique: true });
db.employees.createIndex({ departmentId: 1 });
db.departments.createIndex({ code: 1 }, { unique: true });
db.attendance.createIndex({ employeeId: 1, date: 1 });
db.leaves.createIndex({ employeeId: 1 });
db.leaves.createIndex({ status: 1 });
db.payroll.createIndex({ employeeId: 1, month: 1, year: 1 });

// AI service indexes
db = db.getSiblingDB('smarterp_ai');
db.query_logs.createIndex({ userId: 1 });
db.query_logs.createIndex({ createdAt: -1 });
db.predictions.createIndex({ type: 1 });
db.anomalies.createIndex({ detectedAt: -1 });
db.anomalies.createIndex({ resolved: 1 });

print('\nMongoDB initialization complete!');
