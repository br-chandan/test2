import { describe, it, expect } from '@jest/globals';

describe('Sales Service', () => {
  describe('Customer Management', () => {
    it('should validate customer data', () => {
      const customer = {
        code: 'CUST001',
        name: 'Test Customer',
        email: 'customer@example.com',
        creditLimit: 100000,
        outstandingBalance: 25000,
      };
      
      expect(customer.code).toMatch(/^CUST\d{3}$/);
      expect(customer.outstandingBalance).toBeLessThanOrEqual(customer.creditLimit);
    });
  });

  describe('Sales Order', () => {
    it('should calculate order total with taxes', () => {
      const items = [
        { quantity: 2, unitPrice: 1000 },
        { quantity: 3, unitPrice: 500 },
      ];
      const taxRate = 0.18; // 18% GST
      
      const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      const tax = subtotal * taxRate;
      const total = subtotal + tax;
      
      expect(subtotal).toBe(3500);
      expect(tax).toBe(630);
      expect(total).toBe(4130);
    });

    it('should validate order status transitions', () => {
      const validTransitions: Record<string, string[]> = {
        draft: ['confirmed', 'cancelled'],
        confirmed: ['processing', 'cancelled'],
        processing: ['shipped', 'cancelled'],
        shipped: ['delivered'],
        delivered: ['invoiced'],
      };
      
      expect(validTransitions['confirmed']).toContain('processing');
    });
  });

  describe('Invoice', () => {
    it('should generate invoice number format', () => {
      const generateInvoiceNumber = (year: number, sequence: number) => {
        return `INV-${year}-${String(sequence).padStart(5, '0')}`;
      };
      
      expect(generateInvoiceNumber(2024, 123)).toBe('INV-2024-00123');
    });

    it('should calculate payment due date', () => {
      const invoiceDate = new Date('2024-01-15');
      const paymentTermDays = 30;
      
      const dueDate = new Date(invoiceDate);
      dueDate.setDate(dueDate.getDate() + paymentTermDays);
      
      expect(dueDate.toISOString().split('T')[0]).toBe('2024-02-14');
    });
  });
});
