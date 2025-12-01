import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),
  
  register: (data: { email: string; password: string; name: string }) =>
    api.post('/api/auth/register', data),
  
  logout: () => api.post('/api/auth/logout'),
  
  getProfile: () => api.get('/api/auth/profile'),
  
  verifyMFA: (code: string) => api.post('/api/auth/verify-mfa', { code }),
};

// Procurement API
export const procurementAPI = {
  // Vendors
  getVendors: (params?: any) => api.get('/api/procurement/vendors', { params }),
  getVendor: (id: string) => api.get(`/api/procurement/vendors/${id}`),
  createVendor: (data: any) => api.post('/api/procurement/vendors', data),
  updateVendor: (id: string, data: any) => api.put(`/api/procurement/vendors/${id}`, data),
  
  // Purchase Orders
  getPurchaseOrders: (params?: any) => api.get('/api/procurement/purchase-orders', { params }),
  getPurchaseOrder: (id: string) => api.get(`/api/procurement/purchase-orders/${id}`),
  createPurchaseOrder: (data: any) => api.post('/api/procurement/purchase-orders', data),
  updatePurchaseOrder: (id: string, data: any) => api.put(`/api/procurement/purchase-orders/${id}`, data),
  approvePurchaseOrder: (id: string) => api.post(`/api/procurement/purchase-orders/${id}/approve`),
  
  // GRN
  getGRNs: (params?: any) => api.get('/api/procurement/grn', { params }),
  createGRN: (data: any) => api.post('/api/procurement/grn', data),
};

// Inventory API
export const inventoryAPI = {
  getItems: (params?: any) => api.get('/api/inventory/items', { params }),
  getItem: (id: string) => api.get(`/api/inventory/items/${id}`),
  createItem: (data: any) => api.post('/api/inventory/items', data),
  updateItem: (id: string, data: any) => api.put(`/api/inventory/items/${id}`, data),
  adjustStock: (id: string, data: any) => api.post(`/api/inventory/items/${id}/adjust`, data),
  transferStock: (data: any) => api.post('/api/inventory/transfer', data),
  getLowStockItems: () => api.get('/api/inventory/low-stock'),
};

// Sales API
export const salesAPI = {
  // Customers
  getCustomers: (params?: any) => api.get('/api/sales/customers', { params }),
  getCustomer: (id: string) => api.get(`/api/sales/customers/${id}`),
  createCustomer: (data: any) => api.post('/api/sales/customers', data),
  
  // Sales Orders
  getSalesOrders: (params?: any) => api.get('/api/sales/orders', { params }),
  getSalesOrder: (id: string) => api.get(`/api/sales/orders/${id}`),
  createSalesOrder: (data: any) => api.post('/api/sales/orders', data),
  
  // Invoices
  getInvoices: (params?: any) => api.get('/api/sales/invoices', { params }),
  createInvoice: (data: any) => api.post('/api/sales/invoices', data),
};

// Finance API
export const financeAPI = {
  getAccounts: (params?: any) => api.get('/api/finance/accounts', { params }),
  getJournalEntries: (params?: any) => api.get('/api/finance/journal-entries', { params }),
  createJournalEntry: (data: any) => api.post('/api/finance/journal-entries', data),
  postJournalEntry: (id: string) => api.post(`/api/finance/journal-entries/${id}/post`),
  getTrialBalance: (params?: any) => api.get('/api/finance/reports/trial-balance', { params }),
  getBalanceSheet: (params?: any) => api.get('/api/finance/reports/balance-sheet', { params }),
  getIncomeStatement: (params?: any) => api.get('/api/finance/reports/income-statement', { params }),
  getPayments: (params?: any) => api.get('/api/finance/payments', { params }),
  createPayment: (data: any) => api.post('/api/finance/payments', data),
};

// HR API
export const hrAPI = {
  getEmployees: (params?: any) => api.get('/api/hr/employees', { params }),
  getEmployee: (id: string) => api.get(`/api/hr/employees/${id}`),
  createEmployee: (data: any) => api.post('/api/hr/employees', data),
  updateEmployee: (id: string, data: any) => api.put(`/api/hr/employees/${id}`, data),
  getAttendance: (id: string, params?: any) => api.get(`/api/hr/attendance/${id}`, { params }),
  checkIn: (employeeId: string) => api.post('/api/hr/attendance/check-in', { employeeId }),
  checkOut: (employeeId: string) => api.post('/api/hr/attendance/check-out', { employeeId }),
  getLeaveRequests: (params?: any) => api.get('/api/hr/leaves', { params }),
  applyLeave: (data: any) => api.post('/api/hr/leaves', data),
  approveLeave: (id: string) => api.post(`/api/hr/leaves/${id}/approve`),
  getPayroll: (params?: any) => api.get('/api/hr/payroll', { params }),
};

// AI API
export const aiAPI = {
  parseQuery: (query: string) => api.post('/api/ai/nlp/parse', { query }),
  chat: (sessionId: string, message: string) => api.post('/api/ai/chat', { sessionId, message }),
  getAutoFillSuggestions: (module: string, context: any) =>
    api.post('/api/ai/autofill/suggestions', { module, context }),
  predictDemand: (historicalData: number[]) =>
    api.post('/api/ai/predict/demand', { historicalData }),
  validatePurchaseOrder: (purchaseOrder: any, context: any) =>
    api.post('/api/ai/validate/purchase-order', { purchaseOrder, context }),
  getDashboardInsights: (data: any) => api.post('/api/ai/insights/dashboard', data),
};

export default api;
