import Decimal from 'decimal.js';
import { v4 as uuidv4 } from 'uuid';
import {
  ChartOfAccounts,
  JournalEntry,
  JournalEntryLine,
  GeneralLedger,
  TaxConfiguration,
  FiscalPeriod,
  Payment,
  sequelize
} from '../models/finance.model';
import { Op, Transaction } from 'sequelize';

// ============== Chart of Accounts Service ==============

interface CreateAccountInput {
  accountCode: string;
  accountName: string;
  accountType: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  parentAccountId?: string;
  description?: string;
}

export class ChartOfAccountsService {
  static async createAccount(input: CreateAccountInput): Promise<ChartOfAccounts> {
    // Determine normal balance based on account type
    const normalBalance = ['ASSET', 'EXPENSE'].includes(input.accountType) ? 'DEBIT' : 'CREDIT';

    const account = await ChartOfAccounts.create({
      ...input,
      isActive: true,
      balance: 0,
      normalBalance
    });

    return account;
  }

  static async getAccountById(id: string): Promise<ChartOfAccounts | null> {
    return ChartOfAccounts.findByPk(id);
  }

  static async getAccountByCode(code: string): Promise<ChartOfAccounts | null> {
    return ChartOfAccounts.findOne({ where: { accountCode: code } });
  }

  static async getAllAccounts(filters?: { accountType?: string; isActive?: boolean }): Promise<ChartOfAccounts[]> {
    const where: any = {};
    if (filters?.accountType) where.accountType = filters.accountType;
    if (filters?.isActive !== undefined) where.isActive = filters.isActive;

    return ChartOfAccounts.findAll({
      where,
      order: [['accountCode', 'ASC']]
    });
  }

  static async updateAccountBalance(accountId: string, amount: number, isDebit: boolean, transaction?: Transaction): Promise<void> {
    const account = await ChartOfAccounts.findByPk(accountId, { transaction });
    if (!account) throw new Error('Account not found');

    const currentBalance = new Decimal(account.balance);
    let newBalance: Decimal;

    // For debit-normal accounts (Asset, Expense): debit increases, credit decreases
    // For credit-normal accounts (Liability, Equity, Revenue): credit increases, debit decreases
    if (account.normalBalance === 'DEBIT') {
      newBalance = isDebit 
        ? currentBalance.plus(amount)
        : currentBalance.minus(amount);
    } else {
      newBalance = isDebit 
        ? currentBalance.minus(amount)
        : currentBalance.plus(amount);
    }

    await account.update({ balance: newBalance.toNumber() }, { transaction });
  }

  static async getTrialBalance(fiscalYear: number, fiscalPeriod?: number): Promise<any[]> {
    const accounts = await ChartOfAccounts.findAll({
      where: { isActive: true },
      order: [['accountCode', 'ASC']]
    });

    return accounts.map(account => ({
      accountCode: account.accountCode,
      accountName: account.accountName,
      accountType: account.accountType,
      debit: account.normalBalance === 'DEBIT' && account.balance > 0 ? account.balance : 0,
      credit: account.normalBalance === 'CREDIT' && account.balance > 0 ? account.balance : 
              (account.normalBalance === 'DEBIT' && account.balance < 0 ? Math.abs(account.balance) : 0)
    }));
  }
}

// ============== Journal Entry Service ==============

interface JournalEntryLineInput {
  accountId: string;
  description?: string;
  debitAmount: number;
  creditAmount: number;
  costCenter?: string;
  project?: string;
}

interface CreateJournalEntryInput {
  entryDate: Date;
  description: string;
  reference?: string;
  sourceDocument?: string;
  sourceType?: 'PURCHASE' | 'SALES' | 'PAYMENT' | 'RECEIPT' | 'ADJUSTMENT' | 'MANUAL';
  lines: JournalEntryLineInput[];
  createdBy: string;
}

export class JournalEntryService {
  static async generateEntryNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await JournalEntry.count({
      where: {
        entryNumber: {
          [Op.like]: `JE-${year}-%`
        }
      }
    });
    return `JE-${year}-${String(count + 1).padStart(6, '0')}`;
  }

  static getFiscalPeriodFromDate(date: Date): { fiscalYear: number; fiscalPeriod: number } {
    const year = date.getFullYear();
    const month = date.getMonth() + 1; // 1-12
    
    // Assuming fiscal year starts in April (Indian FY)
    const fiscalYear = month >= 4 ? year : year - 1;
    const fiscalPeriod = month >= 4 ? month - 3 : month + 9;

    return { fiscalYear, fiscalPeriod };
  }

  static async createJournalEntry(input: CreateJournalEntryInput): Promise<JournalEntry> {
    // Validate that debits equal credits
    const totalDebit = input.lines.reduce((sum, line) => 
      new Decimal(sum).plus(line.debitAmount).toNumber(), 0);
    const totalCredit = input.lines.reduce((sum, line) => 
      new Decimal(sum).plus(line.creditAmount).toNumber(), 0);

    if (new Decimal(totalDebit).minus(totalCredit).abs().toNumber() > 0.01) {
      throw new Error('Journal entry is not balanced: Debits must equal Credits');
    }

    // Validate each line has either debit or credit (not both)
    for (const line of input.lines) {
      if (line.debitAmount > 0 && line.creditAmount > 0) {
        throw new Error('Each line must have either debit or credit, not both');
      }
      if (line.debitAmount === 0 && line.creditAmount === 0) {
        throw new Error('Each line must have a debit or credit amount');
      }
    }

    const entryNumber = await this.generateEntryNumber();
    const { fiscalYear, fiscalPeriod } = this.getFiscalPeriodFromDate(input.entryDate);

    // Check if fiscal period is open
    const period = await FiscalPeriod.findOne({
      where: { fiscalYear, periodNumber: fiscalPeriod }
    });
    if (period && period.status !== 'OPEN') {
      throw new Error('Fiscal period is closed for posting');
    }

    const transaction = await sequelize.transaction();

    try {
      // Create journal entry header
      const journalEntry = await JournalEntry.create({
        entryNumber,
        entryDate: input.entryDate,
        description: input.description,
        reference: input.reference,
        sourceDocument: input.sourceDocument,
        sourceType: input.sourceType,
        totalDebit,
        totalCredit,
        status: 'DRAFT',
        fiscalYear,
        fiscalPeriod,
        createdBy: input.createdBy
      }, { transaction });

      // Create journal entry lines
      for (const lineInput of input.lines) {
        await JournalEntryLine.create({
          journalEntryId: journalEntry.id,
          accountId: lineInput.accountId,
          description: lineInput.description,
          debitAmount: lineInput.debitAmount,
          creditAmount: lineInput.creditAmount,
          costCenter: lineInput.costCenter,
          project: lineInput.project
        }, { transaction });
      }

      await transaction.commit();
      return journalEntry;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  static async postJournalEntry(entryId: string, postedBy: string): Promise<JournalEntry> {
    const transaction = await sequelize.transaction();

    try {
      const journalEntry = await JournalEntry.findByPk(entryId, {
        include: [{ model: JournalEntryLine, as: 'lines' }],
        transaction
      });

      if (!journalEntry) {
        throw new Error('Journal entry not found');
      }

      if (journalEntry.status !== 'DRAFT') {
        throw new Error('Only draft entries can be posted');
      }

      const lines = (journalEntry as any).lines as JournalEntryLine[];

      // Update account balances and create general ledger entries
      for (const line of lines) {
        // Update account balance
        if (line.debitAmount > 0) {
          await ChartOfAccountsService.updateAccountBalance(
            line.accountId, 
            line.debitAmount, 
            true, 
            transaction
          );
        }
        if (line.creditAmount > 0) {
          await ChartOfAccountsService.updateAccountBalance(
            line.accountId, 
            line.creditAmount, 
            false, 
            transaction
          );
        }

        // Get running balance for the account
        const account = await ChartOfAccounts.findByPk(line.accountId, { transaction });

        // Create general ledger entry
        await GeneralLedger.create({
          accountId: line.accountId,
          journalEntryId: journalEntry.id,
          journalEntryLineId: line.id,
          transactionDate: journalEntry.entryDate,
          description: line.description || journalEntry.description,
          debitAmount: line.debitAmount,
          creditAmount: line.creditAmount,
          runningBalance: account?.balance || 0,
          fiscalYear: journalEntry.fiscalYear,
          fiscalPeriod: journalEntry.fiscalPeriod
        }, { transaction });
      }

      // Update journal entry status
      await journalEntry.update({
        status: 'POSTED',
        postedBy,
        postedAt: new Date()
      }, { transaction });

      await transaction.commit();
      return journalEntry;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  static async reverseJournalEntry(entryId: string, reversalDate: Date, createdBy: string): Promise<JournalEntry> {
    const originalEntry = await JournalEntry.findByPk(entryId, {
      include: [{ model: JournalEntryLine, as: 'lines' }]
    });

    if (!originalEntry) {
      throw new Error('Journal entry not found');
    }

    if (originalEntry.status !== 'POSTED') {
      throw new Error('Only posted entries can be reversed');
    }

    const lines = (originalEntry as any).lines as JournalEntryLine[];

    // Create reversing entry with debits and credits swapped
    const reversalLines: JournalEntryLineInput[] = lines.map(line => ({
      accountId: line.accountId,
      description: `Reversal: ${line.description || originalEntry.description}`,
      debitAmount: line.creditAmount,
      creditAmount: line.debitAmount,
      costCenter: line.costCenter,
      project: line.project
    }));

    const reversalEntry = await this.createJournalEntry({
      entryDate: reversalDate,
      description: `Reversal of ${originalEntry.entryNumber}`,
      reference: originalEntry.entryNumber,
      sourceType: 'ADJUSTMENT',
      lines: reversalLines,
      createdBy
    });

    // Post the reversal entry
    await this.postJournalEntry(reversalEntry.id, createdBy);

    // Update original entry
    await originalEntry.update({
      status: 'REVERSED',
      reversedEntryId: reversalEntry.id
    });

    return reversalEntry;
  }

  static async getJournalEntry(id: string): Promise<JournalEntry | null> {
    return JournalEntry.findByPk(id, {
      include: [{
        model: JournalEntryLine,
        as: 'lines',
        include: [{ model: ChartOfAccounts, as: 'account' }]
      }]
    });
  }

  static async getJournalEntries(filters: {
    startDate?: Date;
    endDate?: Date;
    status?: string;
    fiscalYear?: number;
    fiscalPeriod?: number;
  }): Promise<JournalEntry[]> {
    const where: any = {};

    if (filters.startDate && filters.endDate) {
      where.entryDate = { [Op.between]: [filters.startDate, filters.endDate] };
    } else if (filters.startDate) {
      where.entryDate = { [Op.gte]: filters.startDate };
    } else if (filters.endDate) {
      where.entryDate = { [Op.lte]: filters.endDate };
    }

    if (filters.status) where.status = filters.status;
    if (filters.fiscalYear) where.fiscalYear = filters.fiscalYear;
    if (filters.fiscalPeriod) where.fiscalPeriod = filters.fiscalPeriod;

    return JournalEntry.findAll({
      where,
      include: [{ model: JournalEntryLine, as: 'lines' }],
      order: [['entryDate', 'DESC'], ['entryNumber', 'DESC']]
    });
  }
}

// ============== General Ledger Service ==============

export class GeneralLedgerService {
  static async getAccountLedger(
    accountId: string,
    startDate: Date,
    endDate: Date
  ): Promise<GeneralLedger[]> {
    return GeneralLedger.findAll({
      where: {
        accountId,
        transactionDate: { [Op.between]: [startDate, endDate] }
      },
      include: [{ model: JournalEntry }],
      order: [['transactionDate', 'ASC'], ['createdAt', 'ASC']]
    });
  }

  static async getAccountBalance(accountId: string, asOfDate: Date): Promise<number> {
    const result = await GeneralLedger.findOne({
      where: {
        accountId,
        transactionDate: { [Op.lte]: asOfDate }
      },
      order: [['transactionDate', 'DESC'], ['createdAt', 'DESC']]
    });

    return result?.runningBalance || 0;
  }
}

// ============== Tax Service ==============

export class TaxService {
  static async createTaxConfiguration(input: {
    taxCode: string;
    taxName: string;
    taxType: 'GST' | 'VAT' | 'SALES_TAX' | 'WITHHOLDING' | 'CUSTOM';
    rate: number;
    effectiveFrom: Date;
    accountId: string;
    description?: string;
  }): Promise<TaxConfiguration> {
    return TaxConfiguration.create({
      ...input,
      isActive: true
    });
  }

  static async calculateTax(amount: number, taxCode: string): Promise<{ taxAmount: number; rate: number }> {
    const taxConfig = await TaxConfiguration.findOne({
      where: {
        taxCode,
        isActive: true,
        effectiveFrom: { [Op.lte]: new Date() },
        [Op.or]: [
          { effectiveTo: null },
          { effectiveTo: { [Op.gte]: new Date() } }
        ]
      }
    });

    if (!taxConfig) {
      throw new Error(`Tax configuration not found for code: ${taxCode}`);
    }

    const taxAmount = new Decimal(amount)
      .times(taxConfig.rate)
      .dividedBy(100)
      .toDecimalPlaces(2)
      .toNumber();

    return { taxAmount, rate: taxConfig.rate };
  }

  static async getActiveTaxConfigurations(): Promise<TaxConfiguration[]> {
    return TaxConfiguration.findAll({
      where: {
        isActive: true,
        effectiveFrom: { [Op.lte]: new Date() },
        [Op.or]: [
          { effectiveTo: null },
          { effectiveTo: { [Op.gte]: new Date() } }
        ]
      }
    });
  }
}

// ============== Payment Service ==============

export class PaymentService {
  static async generatePaymentNumber(type: 'INCOMING' | 'OUTGOING'): Promise<string> {
    const prefix = type === 'INCOMING' ? 'REC' : 'PAY';
    const year = new Date().getFullYear();
    const count = await Payment.count({
      where: {
        paymentNumber: { [Op.like]: `${prefix}-${year}-%` }
      }
    });
    return `${prefix}-${year}-${String(count + 1).padStart(6, '0')}`;
  }

  static async createPayment(input: {
    paymentDate: Date;
    paymentType: 'INCOMING' | 'OUTGOING';
    paymentMethod: 'CASH' | 'BANK_TRANSFER' | 'CHECK' | 'CREDIT_CARD' | 'OTHER';
    amount: number;
    currency?: string;
    exchangeRate?: number;
    partyType: 'CUSTOMER' | 'VENDOR' | 'EMPLOYEE';
    partyId: string;
    partyName: string;
    bankAccountId?: string;
    reference?: string;
    description?: string;
    createdBy: string;
  }): Promise<Payment> {
    const paymentNumber = await this.generatePaymentNumber(input.paymentType);

    return Payment.create({
      ...input,
      paymentNumber,
      currency: input.currency || 'INR',
      exchangeRate: input.exchangeRate || 1.0,
      status: 'PENDING'
    });
  }

  static async completePayment(
    paymentId: string, 
    cashAccountId: string, 
    receivablePayableAccountId: string,
    createdBy: string
  ): Promise<Payment> {
    const payment = await Payment.findByPk(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status !== 'PENDING') {
      throw new Error('Payment is not in pending status');
    }

    // Create journal entry for the payment
    let journalLines: JournalEntryLineInput[];

    if (payment.paymentType === 'INCOMING') {
      // Incoming payment: Debit Cash/Bank, Credit Receivables
      journalLines = [
        {
          accountId: cashAccountId,
          description: `Receipt from ${payment.partyName}`,
          debitAmount: payment.amount,
          creditAmount: 0
        },
        {
          accountId: receivablePayableAccountId,
          description: `Receipt from ${payment.partyName}`,
          debitAmount: 0,
          creditAmount: payment.amount
        }
      ];
    } else {
      // Outgoing payment: Debit Payables, Credit Cash/Bank
      journalLines = [
        {
          accountId: receivablePayableAccountId,
          description: `Payment to ${payment.partyName}`,
          debitAmount: payment.amount,
          creditAmount: 0
        },
        {
          accountId: cashAccountId,
          description: `Payment to ${payment.partyName}`,
          debitAmount: 0,
          creditAmount: payment.amount
        }
      ];
    }

    // Create and post journal entry
    const journalEntry = await JournalEntryService.createJournalEntry({
      entryDate: payment.paymentDate,
      description: `${payment.paymentType === 'INCOMING' ? 'Receipt' : 'Payment'} - ${payment.paymentNumber}`,
      reference: payment.reference,
      sourceDocument: payment.paymentNumber,
      sourceType: payment.paymentType === 'INCOMING' ? 'RECEIPT' : 'PAYMENT',
      lines: journalLines,
      createdBy
    });

    await JournalEntryService.postJournalEntry(journalEntry.id, createdBy);

    // Update payment status
    await payment.update({
      status: 'COMPLETED',
      journalEntryId: journalEntry.id
    });

    return payment;
  }

  static async getPayments(filters: {
    partyType?: string;
    partyId?: string;
    paymentType?: string;
    status?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<Payment[]> {
    const where: any = {};

    if (filters.partyType) where.partyType = filters.partyType;
    if (filters.partyId) where.partyId = filters.partyId;
    if (filters.paymentType) where.paymentType = filters.paymentType;
    if (filters.status) where.status = filters.status;
    if (filters.startDate && filters.endDate) {
      where.paymentDate = { [Op.between]: [filters.startDate, filters.endDate] };
    }

    return Payment.findAll({
      where,
      order: [['paymentDate', 'DESC'], ['paymentNumber', 'DESC']]
    });
  }
}

// ============== Fiscal Period Service ==============

export class FiscalPeriodService {
  static async createFiscalYear(year: number): Promise<FiscalPeriod[]> {
    const periods: FiscalPeriod[] = [];
    const monthNames = [
      'April', 'May', 'June', 'July', 'August', 'September',
      'October', 'November', 'December', 'January', 'February', 'March'
    ];

    for (let i = 0; i < 12; i++) {
      const periodNumber = i + 1;
      const monthIndex = i < 9 ? i + 3 : i - 9; // April=3, March=2
      const startYear = i < 9 ? year : year + 1;
      const startDate = new Date(startYear, monthIndex, 1);
      const endDate = new Date(startYear, monthIndex + 1, 0);

      const period = await FiscalPeriod.create({
        fiscalYear: year,
        periodNumber,
        periodName: `${monthNames[i]} ${startYear}`,
        startDate,
        endDate,
        status: 'OPEN'
      });

      periods.push(period);
    }

    return periods;
  }

  static async closePeriod(fiscalYear: number, periodNumber: number, closedBy: string): Promise<FiscalPeriod> {
    const period = await FiscalPeriod.findOne({
      where: { fiscalYear, periodNumber }
    });

    if (!period) {
      throw new Error('Fiscal period not found');
    }

    if (period.status === 'LOCKED') {
      throw new Error('Period is already locked');
    }

    // Check if previous periods are closed
    if (periodNumber > 1) {
      const previousPeriod = await FiscalPeriod.findOne({
        where: { fiscalYear, periodNumber: periodNumber - 1 }
      });
      if (previousPeriod && previousPeriod.status === 'OPEN') {
        throw new Error('Previous periods must be closed first');
      }
    }

    await period.update({
      status: 'CLOSED',
      closedBy,
      closedAt: new Date()
    });

    return period;
  }

  static async getOpenPeriods(): Promise<FiscalPeriod[]> {
    return FiscalPeriod.findAll({
      where: { status: 'OPEN' },
      order: [['fiscalYear', 'ASC'], ['periodNumber', 'ASC']]
    });
  }
}

// ============== Financial Reports Service ==============

export class FinancialReportsService {
  static async getBalanceSheet(asOfDate: Date): Promise<any> {
    const accounts = await ChartOfAccounts.findAll({
      where: { isActive: true },
      order: [['accountType', 'ASC'], ['accountCode', 'ASC']]
    });

    const assets = accounts.filter(a => a.accountType === 'ASSET');
    const liabilities = accounts.filter(a => a.accountType === 'LIABILITY');
    const equity = accounts.filter(a => a.accountType === 'EQUITY');

    const totalAssets = assets.reduce((sum, a) => new Decimal(sum).plus(a.balance).toNumber(), 0);
    const totalLiabilities = liabilities.reduce((sum, a) => new Decimal(sum).plus(a.balance).toNumber(), 0);
    const totalEquity = equity.reduce((sum, a) => new Decimal(sum).plus(a.balance).toNumber(), 0);

    return {
      asOfDate,
      assets: {
        accounts: assets.map(a => ({
          code: a.accountCode,
          name: a.accountName,
          balance: a.balance
        })),
        total: totalAssets
      },
      liabilities: {
        accounts: liabilities.map(a => ({
          code: a.accountCode,
          name: a.accountName,
          balance: a.balance
        })),
        total: totalLiabilities
      },
      equity: {
        accounts: equity.map(a => ({
          code: a.accountCode,
          name: a.accountName,
          balance: a.balance
        })),
        total: totalEquity
      },
      totalLiabilitiesAndEquity: new Decimal(totalLiabilities).plus(totalEquity).toNumber()
    };
  }

  static async getIncomeStatement(startDate: Date, endDate: Date): Promise<any> {
    const accounts = await ChartOfAccounts.findAll({
      where: { 
        isActive: true,
        accountType: { [Op.in]: ['REVENUE', 'EXPENSE'] }
      },
      order: [['accountType', 'ASC'], ['accountCode', 'ASC']]
    });

    // Get movements for the period
    const movements = await GeneralLedger.findAll({
      where: {
        transactionDate: { [Op.between]: [startDate, endDate] }
      },
      include: [{ model: ChartOfAccounts, as: 'account' }]
    });

    // Calculate period totals by account
    const periodTotals: { [key: string]: { debit: number; credit: number } } = {};
    movements.forEach(m => {
      if (!periodTotals[m.accountId]) {
        periodTotals[m.accountId] = { debit: 0, credit: 0 };
      }
      periodTotals[m.accountId].debit += m.debitAmount;
      periodTotals[m.accountId].credit += m.creditAmount;
    });

    const revenueAccounts = accounts.filter(a => a.accountType === 'REVENUE');
    const expenseAccounts = accounts.filter(a => a.accountType === 'EXPENSE');

    const totalRevenue = revenueAccounts.reduce((sum, a) => {
      const movement = periodTotals[a.id] || { debit: 0, credit: 0 };
      return new Decimal(sum).plus(movement.credit).minus(movement.debit).toNumber();
    }, 0);

    const totalExpenses = expenseAccounts.reduce((sum, a) => {
      const movement = periodTotals[a.id] || { debit: 0, credit: 0 };
      return new Decimal(sum).plus(movement.debit).minus(movement.credit).toNumber();
    }, 0);

    return {
      period: { startDate, endDate },
      revenue: {
        accounts: revenueAccounts.map(a => ({
          code: a.accountCode,
          name: a.accountName,
          amount: periodTotals[a.id] 
            ? (periodTotals[a.id].credit - periodTotals[a.id].debit) 
            : 0
        })),
        total: totalRevenue
      },
      expenses: {
        accounts: expenseAccounts.map(a => ({
          code: a.accountCode,
          name: a.accountName,
          amount: periodTotals[a.id]
            ? (periodTotals[a.id].debit - periodTotals[a.id].credit)
            : 0
        })),
        total: totalExpenses
      },
      netIncome: new Decimal(totalRevenue).minus(totalExpenses).toNumber()
    };
  }

  static async getCashFlowStatement(startDate: Date, endDate: Date): Promise<any> {
    // Simplified cash flow - would need more complex logic in production
    const cashAccounts = await ChartOfAccounts.findAll({
      where: {
        accountCode: { [Op.like]: '1%' }, // Assuming cash accounts start with 1
        accountName: { [Op.iLike]: '%cash%' }
      }
    });

    const cashMovements = await GeneralLedger.findAll({
      where: {
        accountId: { [Op.in]: cashAccounts.map(a => a.id) },
        transactionDate: { [Op.between]: [startDate, endDate] }
      },
      include: [{ model: JournalEntry }],
      order: [['transactionDate', 'ASC']]
    });

    return {
      period: { startDate, endDate },
      movements: cashMovements.map(m => ({
        date: m.transactionDate,
        description: m.description,
        inflow: m.debitAmount,
        outflow: m.creditAmount,
        balance: m.runningBalance
      })),
      netCashFlow: cashMovements.reduce((sum, m) => 
        new Decimal(sum).plus(m.debitAmount).minus(m.creditAmount).toNumber(), 0)
    };
  }
}
