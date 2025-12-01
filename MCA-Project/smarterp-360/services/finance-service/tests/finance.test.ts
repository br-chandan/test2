import { describe, it, expect } from '@jest/globals';
import Decimal from 'decimal.js';

describe('Finance Service', () => {
  describe('Double Entry Accounting', () => {
    it('should validate debit equals credit', () => {
      const journalEntry = {
        lines: [
          { accountCode: '1000', debit: new Decimal(10000), credit: new Decimal(0) },
          { accountCode: '4000', debit: new Decimal(0), credit: new Decimal(10000) },
        ],
      };
      
      const totalDebit = journalEntry.lines.reduce(
        (sum, line) => sum.plus(line.debit),
        new Decimal(0)
      );
      const totalCredit = journalEntry.lines.reduce(
        (sum, line) => sum.plus(line.credit),
        new Decimal(0)
      );
      
      expect(totalDebit.equals(totalCredit)).toBe(true);
    });
  });

  describe('Chart of Accounts', () => {
    it('should validate account code format', () => {
      const isValidAccountCode = (code: string) => {
        return /^\d{4}$/.test(code);
      };
      
      expect(isValidAccountCode('1000')).toBe(true);
      expect(isValidAccountCode('100')).toBe(false);
      expect(isValidAccountCode('ABCD')).toBe(false);
    });

    it('should categorize accounts correctly', () => {
      const getAccountType = (code: string) => {
        const prefix = parseInt(code[0]);
        switch (prefix) {
          case 1: return 'Asset';
          case 2: return 'Liability';
          case 3: return 'Equity';
          case 4: return 'Revenue';
          case 5: return 'Expense';
          default: return 'Unknown';
        }
      };
      
      expect(getAccountType('1000')).toBe('Asset');
      expect(getAccountType('2000')).toBe('Liability');
      expect(getAccountType('4000')).toBe('Revenue');
    });
  });

  describe('Tax Calculations', () => {
    it('should calculate GST correctly', () => {
      const baseAmount = new Decimal(10000);
      const gstRate = new Decimal(0.18);
      
      const gstAmount = baseAmount.times(gstRate);
      const totalAmount = baseAmount.plus(gstAmount);
      
      expect(gstAmount.toNumber()).toBe(1800);
      expect(totalAmount.toNumber()).toBe(11800);
    });

    it('should split CGST and SGST', () => {
      const gstAmount = new Decimal(1800);
      const cgst = gstAmount.dividedBy(2);
      const sgst = gstAmount.dividedBy(2);
      
      expect(cgst.toNumber()).toBe(900);
      expect(sgst.toNumber()).toBe(900);
    });
  });

  describe('Trial Balance', () => {
    it('should balance debits and credits', () => {
      const accounts = [
        { code: '1000', debit: 50000, credit: 0 },
        { code: '1100', debit: 25000, credit: 0 },
        { code: '2000', debit: 0, credit: 30000 },
        { code: '3000', debit: 0, credit: 45000 },
      ];
      
      const totalDebit = accounts.reduce((sum, acc) => sum + acc.debit, 0);
      const totalCredit = accounts.reduce((sum, acc) => sum + acc.credit, 0);
      
      expect(totalDebit).toBe(totalCredit);
    });
  });
});
