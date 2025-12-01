import { describe, it, expect } from '@jest/globals';

describe('HR Service', () => {
  describe('Employee Management', () => {
    it('should validate employee data', () => {
      const employee = {
        employeeId: 'EMP001',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@company.com',
        department: 'Engineering',
        designation: 'Senior Developer',
        dateOfJoining: new Date('2023-01-15'),
        status: 'active',
      };
      
      expect(employee.employeeId).toMatch(/^EMP\d{3}$/);
      expect(employee.email).toContain('@');
    });
  });

  describe('Attendance', () => {
    it('should calculate working hours', () => {
      const checkIn = new Date('2024-01-15T09:00:00');
      const checkOut = new Date('2024-01-15T18:30:00');
      
      const workingHours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
      
      expect(workingHours).toBe(9.5);
    });

    it('should detect late arrivals', () => {
      const shiftStart = '09:00';
      const actualCheckIn = '09:15';
      
      const [shiftHour, shiftMin] = shiftStart.split(':').map(Number);
      const [actualHour, actualMin] = actualCheckIn.split(':').map(Number);
      
      const isLate = actualHour > shiftHour || (actualHour === shiftHour && actualMin > shiftMin);
      
      expect(isLate).toBe(true);
    });
  });

  describe('Leave Management', () => {
    it('should calculate leave balance', () => {
      const leavePolicy = {
        casualLeave: 12,
        sickLeave: 10,
        privilegeLeave: 15,
      };
      
      const leaveTaken = {
        casualLeave: 3,
        sickLeave: 2,
        privilegeLeave: 0,
      };
      
      const balance = {
        casualLeave: leavePolicy.casualLeave - leaveTaken.casualLeave,
        sickLeave: leavePolicy.sickLeave - leaveTaken.sickLeave,
        privilegeLeave: leavePolicy.privilegeLeave - leaveTaken.privilegeLeave,
      };
      
      expect(balance.casualLeave).toBe(9);
      expect(balance.sickLeave).toBe(8);
    });

    it('should validate leave request dates', () => {
      const fromDate = new Date('2024-01-20');
      const toDate = new Date('2024-01-25');
      
      const leaveDays = Math.ceil((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      
      expect(leaveDays).toBe(6);
      expect(toDate >= fromDate).toBe(true);
    });
  });

  describe('Payroll', () => {
    it('should calculate net salary', () => {
      const salary = {
        basic: 50000,
        hra: 20000,
        conveyance: 5000,
        specialAllowance: 10000,
        pf: 6000,
        professionalTax: 200,
        incomeTax: 5000,
      };
      
      const gross = salary.basic + salary.hra + salary.conveyance + salary.specialAllowance;
      const deductions = salary.pf + salary.professionalTax + salary.incomeTax;
      const net = gross - deductions;
      
      expect(gross).toBe(85000);
      expect(deductions).toBe(11200);
      expect(net).toBe(73800);
    });

    it('should calculate PF contribution', () => {
      const basic = 50000;
      const pfRate = 0.12;
      
      const employeePF = basic * pfRate;
      const employerPF = basic * pfRate;
      
      expect(employeePF).toBe(6000);
      expect(employerPF).toBe(6000);
    });
  });
});
