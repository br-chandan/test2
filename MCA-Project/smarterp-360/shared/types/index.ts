// Common Types for SmartERP 360

// Base Response Type
export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
  timestamp: string;
  requestId?: string;
}

// Pagination
export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

// User & Auth Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  permissions: Permission[];
  department?: string;
  isActive: boolean;
  mfaEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type UserRole = 'admin' | 'manager' | 'user' | 'viewer';

export interface Permission {
  resource: string;
  actions: ('create' | 'read' | 'update' | 'delete')[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// Vendor Types
export interface Vendor {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  address: Address;
  taxId?: string;
  category: string;
  rating: number;
  status: 'active' | 'inactive' | 'blocked';
  paymentTerms: string;
  createdAt: Date;
  updatedAt: Date;
}

// Address Type
export interface Address {
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
}

// Purchase Order Types
export interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendorId: string;
  vendor?: Vendor;
  items: PurchaseOrderItem[];
  status: POStatus;
  totalAmount: number;
  currency: string;
  expectedDeliveryDate: Date;
  notes?: string;
  approvedBy?: string;
  approvedAt?: Date;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  receivedQuantity: number;
  unit: string;
}

export type POStatus = 'draft' | 'pending_approval' | 'approved' | 'sent' | 'partial' | 'completed' | 'cancelled';

// Goods Receipt Note
export interface GoodsReceiptNote {
  id: string;
  grnNumber: string;
  purchaseOrderId: string;
  vendorId: string;
  items: GRNItem[];
  receivedDate: Date;
  status: 'pending' | 'inspected' | 'accepted' | 'rejected';
  inspectedBy?: string;
  notes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface GRNItem {
  productId: string;
  orderedQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  reason?: string;
}

// Inventory Types
export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category: string;
  subcategory?: string;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  reorderLevel: number;
  reorderQuantity: number;
  unitPrice: number;
  costPrice: number;
  location: WarehouseLocation;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  lastRestockedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface WarehouseLocation {
  warehouseId: string;
  zone: string;
  rack: string;
  shelf: string;
}

export interface StockMovement {
  id: string;
  itemId: string;
  type: 'in' | 'out' | 'transfer' | 'adjustment';
  quantity: number;
  fromLocation?: WarehouseLocation;
  toLocation?: WarehouseLocation;
  referenceType: 'purchase' | 'sale' | 'return' | 'adjustment';
  referenceId: string;
  notes?: string;
  createdBy: string;
  createdAt: Date;
}

// Customer Types
export interface Customer {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  address: Address;
  billingAddress?: Address;
  type: 'individual' | 'business';
  taxId?: string;
  creditLimit: number;
  outstandingBalance: number;
  category: 'regular' | 'premium' | 'vip';
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

// Sales Types
export interface SalesQuotation {
  id: string;
  quotationNumber: string;
  customerId: string;
  customer?: Customer;
  items: SalesItem[];
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  validUntil: Date;
  totalAmount: number;
  discount: number;
  tax: number;
  notes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SalesOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customer?: Customer;
  quotationId?: string;
  items: SalesItem[];
  status: SalesOrderStatus;
  totalAmount: number;
  discount: number;
  tax: number;
  paymentStatus: 'pending' | 'partial' | 'paid';
  shippingAddress: Address;
  expectedDeliveryDate?: Date;
  notes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SalesItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  totalPrice: number;
}

export type SalesOrderStatus = 'draft' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

// Invoice Types
export interface Invoice {
  id: string;
  invoiceNumber: string;
  salesOrderId: string;
  customerId: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  paidAmount: number;
  dueDate: Date;
  status: 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'cancelled';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

// Finance Types
export interface LedgerEntry {
  id: string;
  entryNumber: string;
  date: Date;
  accountId: string;
  account?: Account;
  debit: number;
  credit: number;
  description: string;
  referenceType: string;
  referenceId: string;
  createdBy: string;
  createdAt: Date;
}

export interface Account {
  id: string;
  code: string;
  name: string;
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  parentId?: string;
  balance: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface JournalEntry {
  id: string;
  journalNumber: string;
  date: Date;
  description: string;
  entries: JournalLine[];
  status: 'draft' | 'posted' | 'reversed';
  totalDebit: number;
  totalCredit: number;
  createdBy: string;
  approvedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface JournalLine {
  accountId: string;
  debit: number;
  credit: number;
  description?: string;
}

// Employee Types
export interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: Date;
  dateOfJoining: Date;
  department: string;
  designation: string;
  managerId?: string;
  employmentType: 'full_time' | 'part_time' | 'contract' | 'intern';
  status: 'active' | 'inactive' | 'terminated';
  address: Address;
  bankDetails?: BankDetails;
  salary: SalaryDetails;
  createdAt: Date;
  updatedAt: Date;
}

export interface BankDetails {
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  accountType: 'savings' | 'current';
}

export interface SalaryDetails {
  basic: number;
  hra: number;
  allowances: number;
  deductions: number;
  grossSalary: number;
  netSalary: number;
}

export interface Attendance {
  id: string;
  employeeId: string;
  date: Date;
  checkIn?: Date;
  checkOut?: Date;
  status: 'present' | 'absent' | 'half_day' | 'leave' | 'holiday';
  workHours?: number;
  notes?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveType: 'casual' | 'sick' | 'earned' | 'maternity' | 'paternity' | 'unpaid';
  startDate: Date;
  endDate: Date;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  approvedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

// AI Types
export interface AIQuery {
  query: string;
  context?: Record<string, any>;
  userId: string;
}

export interface AIResponse {
  intent: string;
  entities: AIEntity[];
  response: string;
  data?: any;
  confidence: number;
  suggestions?: string[];
}

export interface AIEntity {
  type: string;
  value: any;
  confidence: number;
}

export interface AnomalyAlert {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  module: string;
  description: string;
  data: Record<string, any>;
  status: 'new' | 'acknowledged' | 'resolved' | 'dismissed';
  createdAt: Date;
  resolvedAt?: Date;
}

export interface AutofillSuggestion {
  field: string;
  value: any;
  confidence: number;
  source: string;
}

// Event Types
export interface DomainEvent {
  id: string;
  type: string;
  aggregateId: string;
  aggregateType: string;
  payload: Record<string, any>;
  metadata: EventMetadata;
  timestamp: Date;
}

export interface EventMetadata {
  correlationId: string;
  userId: string;
  source: string;
  version: number;
}

// Audit Types
export interface AuditLog {
  id: string;
  action: string;
  resource: string;
  resourceId: string;
  userId: string;
  changes?: {
    before: Record<string, any>;
    after: Record<string, any>;
  };
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}
