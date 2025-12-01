// Constants for SmartERP 360

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

// API Versions
export const API_VERSIONS = {
  V1: 'v1',
  V2: 'v2',
} as const;

// Service Names
export const SERVICES = {
  API_GATEWAY: 'api-gateway',
  AUTH: 'auth-service',
  PROCUREMENT: 'procurement-service',
  INVENTORY: 'inventory-service',
  SALES: 'sales-service',
  FINANCE: 'finance-service',
  HR: 'hr-service',
  AI: 'ai-service',
} as const;

// Event Types
export const EVENT_TYPES = {
  // Procurement Events
  VENDOR_CREATED: 'vendor.created',
  VENDOR_UPDATED: 'vendor.updated',
  PO_CREATED: 'purchase_order.created',
  PO_APPROVED: 'purchase_order.approved',
  PO_CANCELLED: 'purchase_order.cancelled',
  GRN_CREATED: 'goods_receipt.created',
  GRN_ACCEPTED: 'goods_receipt.accepted',

  // Inventory Events
  STOCK_UPDATED: 'inventory.stock_updated',
  STOCK_LOW: 'inventory.stock_low',
  STOCK_OUT: 'inventory.stock_out',
  STOCK_TRANSFER: 'inventory.stock_transfer',

  // Sales Events
  QUOTATION_CREATED: 'quotation.created',
  QUOTATION_ACCEPTED: 'quotation.accepted',
  ORDER_CREATED: 'sales_order.created',
  ORDER_CONFIRMED: 'sales_order.confirmed',
  ORDER_SHIPPED: 'sales_order.shipped',
  ORDER_DELIVERED: 'sales_order.delivered',
  INVOICE_GENERATED: 'invoice.generated',
  PAYMENT_RECEIVED: 'payment.received',

  // Finance Events
  JOURNAL_POSTED: 'journal.posted',
  LEDGER_UPDATED: 'ledger.updated',
  TAX_CALCULATED: 'tax.calculated',

  // HR Events
  EMPLOYEE_CREATED: 'employee.created',
  EMPLOYEE_UPDATED: 'employee.updated',
  ATTENDANCE_MARKED: 'attendance.marked',
  LEAVE_REQUESTED: 'leave.requested',
  LEAVE_APPROVED: 'leave.approved',
  SALARY_PROCESSED: 'salary.processed',

  // AI Events
  ANOMALY_DETECTED: 'ai.anomaly_detected',
  PREDICTION_MADE: 'ai.prediction_made',
} as const;

// Kafka Topics
export const KAFKA_TOPICS = {
  PROCUREMENT: 'smarterp.procurement',
  INVENTORY: 'smarterp.inventory',
  SALES: 'smarterp.sales',
  FINANCE: 'smarterp.finance',
  HR: 'smarterp.hr',
  AI: 'smarterp.ai',
  NOTIFICATIONS: 'smarterp.notifications',
  AUDIT: 'smarterp.audit',
} as const;

// Queue Names (RabbitMQ)
export const QUEUES = {
  PROCUREMENT_QUEUE: 'procurement_queue',
  INVENTORY_QUEUE: 'inventory_queue',
  SALES_QUEUE: 'sales_queue',
  FINANCE_QUEUE: 'finance_queue',
  HR_QUEUE: 'hr_queue',
  AI_QUEUE: 'ai_queue',
  NOTIFICATION_QUEUE: 'notification_queue',
} as const;

// User Roles
export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  USER: 'user',
  VIEWER: 'viewer',
} as const;

// Permissions
export const PERMISSIONS = {
  // Procurement
  PROCUREMENT_READ: 'procurement:read',
  PROCUREMENT_CREATE: 'procurement:create',
  PROCUREMENT_UPDATE: 'procurement:update',
  PROCUREMENT_DELETE: 'procurement:delete',
  PROCUREMENT_APPROVE: 'procurement:approve',

  // Inventory
  INVENTORY_READ: 'inventory:read',
  INVENTORY_CREATE: 'inventory:create',
  INVENTORY_UPDATE: 'inventory:update',
  INVENTORY_DELETE: 'inventory:delete',
  INVENTORY_TRANSFER: 'inventory:transfer',

  // Sales
  SALES_READ: 'sales:read',
  SALES_CREATE: 'sales:create',
  SALES_UPDATE: 'sales:update',
  SALES_DELETE: 'sales:delete',
  SALES_APPROVE: 'sales:approve',

  // Finance
  FINANCE_READ: 'finance:read',
  FINANCE_CREATE: 'finance:create',
  FINANCE_UPDATE: 'finance:update',
  FINANCE_DELETE: 'finance:delete',
  FINANCE_POST: 'finance:post',

  // HR
  HR_READ: 'hr:read',
  HR_CREATE: 'hr:create',
  HR_UPDATE: 'hr:update',
  HR_DELETE: 'hr:delete',
  HR_APPROVE: 'hr:approve',

  // Admin
  ADMIN_ALL: 'admin:all',
} as const;

// Role Permissions Mapping
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [PERMISSIONS.ADMIN_ALL],
  [ROLES.MANAGER]: [
    PERMISSIONS.PROCUREMENT_READ,
    PERMISSIONS.PROCUREMENT_CREATE,
    PERMISSIONS.PROCUREMENT_UPDATE,
    PERMISSIONS.PROCUREMENT_APPROVE,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_CREATE,
    PERMISSIONS.INVENTORY_UPDATE,
    PERMISSIONS.INVENTORY_TRANSFER,
    PERMISSIONS.SALES_READ,
    PERMISSIONS.SALES_CREATE,
    PERMISSIONS.SALES_UPDATE,
    PERMISSIONS.SALES_APPROVE,
    PERMISSIONS.FINANCE_READ,
    PERMISSIONS.FINANCE_CREATE,
    PERMISSIONS.HR_READ,
    PERMISSIONS.HR_APPROVE,
  ],
  [ROLES.USER]: [
    PERMISSIONS.PROCUREMENT_READ,
    PERMISSIONS.PROCUREMENT_CREATE,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_UPDATE,
    PERMISSIONS.SALES_READ,
    PERMISSIONS.SALES_CREATE,
    PERMISSIONS.FINANCE_READ,
    PERMISSIONS.HR_READ,
  ],
  [ROLES.VIEWER]: [
    PERMISSIONS.PROCUREMENT_READ,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.SALES_READ,
    PERMISSIONS.FINANCE_READ,
    PERMISSIONS.HR_READ,
  ],
} as const;

// Tax Rates (India GST)
export const TAX_RATES = {
  GST_0: 0,
  GST_5: 5,
  GST_12: 12,
  GST_18: 18,
  GST_28: 28,
} as const;

// Currency Codes
export const CURRENCIES = {
  INR: 'INR',
  USD: 'USD',
  EUR: 'EUR',
  GBP: 'GBP',
} as const;

// Date Formats
export const DATE_FORMATS = {
  ISO: 'YYYY-MM-DDTHH:mm:ss.sssZ',
  SHORT: 'DD/MM/YYYY',
  LONG: 'DD MMMM YYYY',
  TIME: 'HH:mm:ss',
  DATETIME: 'DD/MM/YYYY HH:mm',
} as const;

// Pagination Defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

// Rate Limiting
export const RATE_LIMIT = {
  WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  MAX_REQUESTS: 100,
} as const;

// Cache TTL (in seconds)
export const CACHE_TTL = {
  SHORT: 60, // 1 minute
  MEDIUM: 300, // 5 minutes
  LONG: 3600, // 1 hour
  DAY: 86400, // 24 hours
} as const;

// File Upload
export const FILE_UPLOAD = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.gif', '.pdf', '.xls', '.xlsx'],
} as const;

// AI Configuration
export const AI_CONFIG = {
  MIN_CONFIDENCE: 0.7,
  MAX_SUGGESTIONS: 5,
  ANOMALY_THRESHOLD: 0.85,
} as const;

// Regular Expressions
export const REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_IN: /^[6-9]\d{9}$/,
  PAN: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
  GST: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
  IFSC: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  PINCODE: /^[1-9][0-9]{5}$/,
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  UNAUTHORIZED: 'You are not authorized to access this resource',
  FORBIDDEN: 'Access denied',
  NOT_FOUND: 'Resource not found',
  VALIDATION_ERROR: 'Validation failed',
  INTERNAL_ERROR: 'An internal error occurred',
  RATE_LIMIT_EXCEEDED: 'Too many requests, please try again later',
  TOKEN_EXPIRED: 'Your session has expired, please login again',
  INVALID_CREDENTIALS: 'Invalid email or password',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  CREATED: 'Created successfully',
  UPDATED: 'Updated successfully',
  DELETED: 'Deleted successfully',
  APPROVED: 'Approved successfully',
  REJECTED: 'Rejected successfully',
} as const;
