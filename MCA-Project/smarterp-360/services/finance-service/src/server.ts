import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import {
  sequelize,
  ChartOfAccounts,
  JournalEntry,
  FiscalPeriod,
  TaxConfiguration,
  Payment
} from './models/finance.model';
import {
  ChartOfAccountsService,
  JournalEntryService,
  GeneralLedgerService,
  TaxService,
  PaymentService,
  FiscalPeriodService,
  FinancialReportsService
} from './services/finance.service';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3005;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = uuidv4();
  (req as any).requestId = requestId;
  console.log(`[${new Date().toISOString()}] ${requestId} ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'healthy', service: 'finance-service' });
});

// ============== Chart of Accounts Routes ==============

app.post('/api/accounts', async (req: Request, res: Response) => {
  try {
    const account = await ChartOfAccountsService.createAccount(req.body);
    res.status(201).json({ success: true, data: account });
  } catch (error: any) {
    console.error('Error creating account:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/accounts', async (req: Request, res: Response) => {
  try {
    const { accountType, isActive } = req.query;
    const accounts = await ChartOfAccountsService.getAllAccounts({
      accountType: accountType as string,
      isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined
    });
    res.json({ success: true, data: accounts });
  } catch (error: any) {
    console.error('Error fetching accounts:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/accounts/:id', async (req: Request, res: Response) => {
  try {
    const account = await ChartOfAccountsService.getAccountById(req.params.id);
    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }
    res.json({ success: true, data: account });
  } catch (error: any) {
    console.error('Error fetching account:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/accounts/code/:code', async (req: Request, res: Response) => {
  try {
    const account = await ChartOfAccountsService.getAccountByCode(req.params.code);
    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }
    res.json({ success: true, data: account });
  } catch (error: any) {
    console.error('Error fetching account:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Journal Entry Routes ==============

app.post('/api/journal-entries', async (req: Request, res: Response) => {
  try {
    const entry = await JournalEntryService.createJournalEntry({
      ...req.body,
      createdBy: req.body.createdBy || 'system'
    });
    res.status(201).json({ success: true, data: entry });
  } catch (error: any) {
    console.error('Error creating journal entry:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/journal-entries', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, status, fiscalYear, fiscalPeriod } = req.query;
    const entries = await JournalEntryService.getJournalEntries({
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      status: status as string,
      fiscalYear: fiscalYear ? parseInt(fiscalYear as string) : undefined,
      fiscalPeriod: fiscalPeriod ? parseInt(fiscalPeriod as string) : undefined
    });
    res.json({ success: true, data: entries });
  } catch (error: any) {
    console.error('Error fetching journal entries:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/journal-entries/:id', async (req: Request, res: Response) => {
  try {
    const entry = await JournalEntryService.getJournalEntry(req.params.id);
    if (!entry) {
      return res.status(404).json({ success: false, error: 'Journal entry not found' });
    }
    res.json({ success: true, data: entry });
  } catch (error: any) {
    console.error('Error fetching journal entry:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/journal-entries/:id/post', async (req: Request, res: Response) => {
  try {
    const entry = await JournalEntryService.postJournalEntry(
      req.params.id,
      req.body.postedBy || 'system'
    );
    res.json({ success: true, data: entry, message: 'Journal entry posted successfully' });
  } catch (error: any) {
    console.error('Error posting journal entry:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.post('/api/journal-entries/:id/reverse', async (req: Request, res: Response) => {
  try {
    const reversalEntry = await JournalEntryService.reverseJournalEntry(
      req.params.id,
      new Date(req.body.reversalDate),
      req.body.createdBy || 'system'
    );
    res.json({ success: true, data: reversalEntry, message: 'Journal entry reversed successfully' });
  } catch (error: any) {
    console.error('Error reversing journal entry:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ============== General Ledger Routes ==============

app.get('/api/ledger/:accountId', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ success: false, error: 'startDate and endDate are required' });
    }
    const ledger = await GeneralLedgerService.getAccountLedger(
      req.params.accountId,
      new Date(startDate as string),
      new Date(endDate as string)
    );
    res.json({ success: true, data: ledger });
  } catch (error: any) {
    console.error('Error fetching ledger:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/ledger/:accountId/balance', async (req: Request, res: Response) => {
  try {
    const { asOfDate } = req.query;
    const balance = await GeneralLedgerService.getAccountBalance(
      req.params.accountId,
      asOfDate ? new Date(asOfDate as string) : new Date()
    );
    res.json({ success: true, data: { accountId: req.params.accountId, balance } });
  } catch (error: any) {
    console.error('Error fetching balance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Tax Routes ==============

app.post('/api/taxes', async (req: Request, res: Response) => {
  try {
    const tax = await TaxService.createTaxConfiguration(req.body);
    res.status(201).json({ success: true, data: tax });
  } catch (error: any) {
    console.error('Error creating tax configuration:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/taxes', async (req: Request, res: Response) => {
  try {
    const taxes = await TaxService.getActiveTaxConfigurations();
    res.json({ success: true, data: taxes });
  } catch (error: any) {
    console.error('Error fetching taxes:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/taxes/calculate', async (req: Request, res: Response) => {
  try {
    const { amount, taxCode } = req.body;
    const result = await TaxService.calculateTax(amount, taxCode);
    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error calculating tax:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ============== Payment Routes ==============

app.post('/api/payments', async (req: Request, res: Response) => {
  try {
    const payment = await PaymentService.createPayment({
      ...req.body,
      createdBy: req.body.createdBy || 'system'
    });
    res.status(201).json({ success: true, data: payment });
  } catch (error: any) {
    console.error('Error creating payment:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/payments', async (req: Request, res: Response) => {
  try {
    const { partyType, partyId, paymentType, status, startDate, endDate } = req.query;
    const payments = await PaymentService.getPayments({
      partyType: partyType as string,
      partyId: partyId as string,
      paymentType: paymentType as string,
      status: status as string,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined
    });
    res.json({ success: true, data: payments });
  } catch (error: any) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/payments/:id/complete', async (req: Request, res: Response) => {
  try {
    const { cashAccountId, receivablePayableAccountId, completedBy } = req.body;
    const payment = await PaymentService.completePayment(
      req.params.id,
      cashAccountId,
      receivablePayableAccountId,
      completedBy || 'system'
    );
    res.json({ success: true, data: payment, message: 'Payment completed successfully' });
  } catch (error: any) {
    console.error('Error completing payment:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ============== Fiscal Period Routes ==============

app.post('/api/fiscal-periods/create-year', async (req: Request, res: Response) => {
  try {
    const { year } = req.body;
    const periods = await FiscalPeriodService.createFiscalYear(year);
    res.status(201).json({ success: true, data: periods, message: `Fiscal year ${year} created` });
  } catch (error: any) {
    console.error('Error creating fiscal year:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/fiscal-periods/open', async (req: Request, res: Response) => {
  try {
    const periods = await FiscalPeriodService.getOpenPeriods();
    res.json({ success: true, data: periods });
  } catch (error: any) {
    console.error('Error fetching open periods:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/fiscal-periods/close', async (req: Request, res: Response) => {
  try {
    const { fiscalYear, periodNumber, closedBy } = req.body;
    const period = await FiscalPeriodService.closePeriod(fiscalYear, periodNumber, closedBy || 'system');
    res.json({ success: true, data: period, message: 'Period closed successfully' });
  } catch (error: any) {
    console.error('Error closing period:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ============== Financial Reports Routes ==============

app.get('/api/reports/trial-balance', async (req: Request, res: Response) => {
  try {
    const { fiscalYear, fiscalPeriod } = req.query;
    const trialBalance = await ChartOfAccountsService.getTrialBalance(
      parseInt(fiscalYear as string) || new Date().getFullYear(),
      fiscalPeriod ? parseInt(fiscalPeriod as string) : undefined
    );
    res.json({ success: true, data: trialBalance });
  } catch (error: any) {
    console.error('Error generating trial balance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/reports/balance-sheet', async (req: Request, res: Response) => {
  try {
    const { asOfDate } = req.query;
    const balanceSheet = await FinancialReportsService.getBalanceSheet(
      asOfDate ? new Date(asOfDate as string) : new Date()
    );
    res.json({ success: true, data: balanceSheet });
  } catch (error: any) {
    console.error('Error generating balance sheet:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/reports/income-statement', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ success: false, error: 'startDate and endDate are required' });
    }
    const incomeStatement = await FinancialReportsService.getIncomeStatement(
      new Date(startDate as string),
      new Date(endDate as string)
    );
    res.json({ success: true, data: incomeStatement });
  } catch (error: any) {
    console.error('Error generating income statement:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/reports/cash-flow', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ success: false, error: 'startDate and endDate are required' });
    }
    const cashFlow = await FinancialReportsService.getCashFlowStatement(
      new Date(startDate as string),
      new Date(endDate as string)
    );
    res.json({ success: true, data: cashFlow });
  } catch (error: any) {
    console.error('Error generating cash flow statement:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// Start server
const startServer = async () => {
  try {
    // Sync database
    await sequelize.sync({ alter: true });
    console.log('PostgreSQL database synchronized');

    app.listen(PORT, () => {
      console.log(`Finance service running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
