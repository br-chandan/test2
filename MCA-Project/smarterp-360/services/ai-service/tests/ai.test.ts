import { describe, it, expect } from '@jest/globals';

describe('AI Service', () => {
  describe('NLP Query Processing', () => {
    it('should extract intent from query', () => {
      const extractIntent = (query: string) => {
        const lowerQuery = query.toLowerCase();
        if (lowerQuery.includes('show') || lowerQuery.includes('list') || lowerQuery.includes('get')) {
          return 'query';
        }
        if (lowerQuery.includes('create') || lowerQuery.includes('add') || lowerQuery.includes('new')) {
          return 'create';
        }
        if (lowerQuery.includes('update') || lowerQuery.includes('modify') || lowerQuery.includes('change')) {
          return 'update';
        }
        return 'unknown';
      };
      
      expect(extractIntent('Show all pending purchase orders')).toBe('query');
      expect(extractIntent('Create new vendor')).toBe('create');
      expect(extractIntent('Update customer details')).toBe('update');
    });

    it('should extract entities from query', () => {
      const extractAmount = (query: string) => {
        // Handle Indian number format with commas (e.g., 1,00,000)
        const amountMatch = query.match(/₹?\s*([\d,]+)/);
        if (amountMatch) {
          return parseFloat(amountMatch[1].replace(/,/g, ''));
        }
        return null;
      };
      
      expect(extractAmount('Show POs above ₹1,00,000')).toBe(100000);
      expect(extractAmount('Orders worth 50000')).toBe(50000);
    });
  });

  describe('Anomaly Detection', () => {
    it('should detect statistical anomalies', () => {
      const data = [100, 102, 98, 101, 99, 500, 103, 97]; // 500 is anomaly
      const mean = data.reduce((a, b) => a + b, 0) / data.length;
      const stdDev = Math.sqrt(
        data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length
      );
      
      const threshold = 2; // 2 standard deviations
      const anomalies = data.filter(val => Math.abs(val - mean) > threshold * stdDev);
      
      expect(anomalies).toContain(500);
      expect(anomalies.length).toBe(1);
    });
  });

  describe('Demand Forecasting', () => {
    it('should calculate moving average', () => {
      const historicalData = [100, 120, 110, 130, 125, 140];
      const windowSize = 3;
      
      const movingAverage = (data: number[], window: number) => {
        const lastValues = data.slice(-window);
        return lastValues.reduce((a, b) => a + b, 0) / window;
      };
      
      const forecast = movingAverage(historicalData, windowSize);
      expect(forecast).toBeCloseTo(131.67, 1);
    });
  });

  describe('Smart Form Filling', () => {
    it('should suggest values based on patterns', () => {
      const history = [
        { vendor: 'VND001', category: 'Electronics', avgOrderValue: 50000 },
        { vendor: 'VND002', category: 'Office', avgOrderValue: 15000 },
      ];
      
      const getSuggestion = (vendorCode: string) => {
        return history.find(h => h.vendor === vendorCode);
      };
      
      const suggestion = getSuggestion('VND001');
      expect(suggestion?.category).toBe('Electronics');
      expect(suggestion?.avgOrderValue).toBe(50000);
    });
  });

  describe('Validation Assistance', () => {
    it('should validate data consistency', () => {
      const validateOrder = (order: { quantity: number; unitPrice: number; total: number }) => {
        const expectedTotal = order.quantity * order.unitPrice;
        return Math.abs(order.total - expectedTotal) < 0.01;
      };
      
      expect(validateOrder({ quantity: 10, unitPrice: 100, total: 1000 })).toBe(true);
      expect(validateOrder({ quantity: 10, unitPrice: 100, total: 900 })).toBe(false);
    });
  });
});
