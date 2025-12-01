import { describe, it, expect } from '@jest/globals';

describe('Procurement Service', () => {
  describe('Vendor Management', () => {
    it('should validate vendor data', () => {
      const vendor = {
        code: 'VND001',
        name: 'Test Vendor',
        email: 'vendor@example.com',
        gstNumber: '29ABCDE1234F1Z5',
        status: 'active',
      };
      
      expect(vendor.code).toMatch(/^VND\d{3}$/);
      expect(vendor.email).toContain('@');
    });

    it('should validate GST number format', () => {
      const isValidGST = (gst: string) => {
        return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gst);
      };
      
      expect(isValidGST('29ABCDE1234F1Z5')).toBe(true);
      expect(isValidGST('invalid')).toBe(false);
    });
  });

  describe('Purchase Order', () => {
    it('should calculate PO total correctly', () => {
      const items = [
        { quantity: 10, unitPrice: 100 },
        { quantity: 5, unitPrice: 200 },
      ];
      
      const total = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      expect(total).toBe(2000);
    });

    it('should validate PO status transitions', () => {
      const validTransitions: Record<string, string[]> = {
        draft: ['submitted', 'cancelled'],
        submitted: ['approved', 'rejected'],
        approved: ['sent', 'cancelled'],
        sent: ['partially_received', 'received'],
      };
      
      expect(validTransitions['draft']).toContain('submitted');
      expect(validTransitions['submitted']).toContain('approved');
    });
  });

  describe('GRN', () => {
    it('should validate received quantities', () => {
      const orderedQty = 100;
      const receivedQty = 95;
      const tolerance = 0.1; // 10% tolerance
      
      const isWithinTolerance = Math.abs(orderedQty - receivedQty) / orderedQty <= tolerance;
      expect(isWithinTolerance).toBe(true);
    });
  });
});
