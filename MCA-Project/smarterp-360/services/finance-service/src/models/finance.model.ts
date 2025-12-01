import { DataTypes, Model, Sequelize } from 'sequelize';

// Initialize Sequelize with PostgreSQL
const sequelize = new Sequelize(
  process.env.POSTGRES_DB || 'smarterp_finance',
  process.env.POSTGRES_USER || 'smarterp',
  process.env.POSTGRES_PASSWORD || 'smarterp360',
  {
    host: process.env.POSTGRES_HOST || 'localhost',
    dialect: 'postgres',
    logging: false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// Chart of Accounts Model
export interface ChartOfAccountsAttributes {
  id?: string;
  accountCode: string;
  accountName: string;
  accountType: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  parentAccountId?: string;
  description?: string;
  isActive: boolean;
  balance: number;
  normalBalance: 'DEBIT' | 'CREDIT';
  createdAt?: Date;
  updatedAt?: Date;
}

export class ChartOfAccounts extends Model<ChartOfAccountsAttributes> implements ChartOfAccountsAttributes {
  public id!: string;
  public accountCode!: string;
  public accountName!: string;
  public accountType!: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  public parentAccountId?: string;
  public description?: string;
  public isActive!: boolean;
  public balance!: number;
  public normalBalance!: 'DEBIT' | 'CREDIT';
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

ChartOfAccounts.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    accountCode: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    accountName: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    accountType: {
      type: DataTypes.ENUM('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'),
      allowNull: false
    },
    parentAccountId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'chart_of_accounts',
        key: 'id'
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    balance: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00
    },
    normalBalance: {
      type: DataTypes.ENUM('DEBIT', 'CREDIT'),
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'chart_of_accounts',
    timestamps: true
  }
);

// Journal Entry Model (Header)
export interface JournalEntryAttributes {
  id?: string;
  entryNumber: string;
  entryDate: Date;
  description: string;
  reference?: string;
  sourceDocument?: string;
  sourceType?: 'PURCHASE' | 'SALES' | 'PAYMENT' | 'RECEIPT' | 'ADJUSTMENT' | 'MANUAL';
  totalDebit: number;
  totalCredit: number;
  status: 'DRAFT' | 'POSTED' | 'REVERSED';
  postedBy?: string;
  postedAt?: Date;
  reversedEntryId?: string;
  fiscalYear: number;
  fiscalPeriod: number;
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class JournalEntry extends Model<JournalEntryAttributes> implements JournalEntryAttributes {
  public id!: string;
  public entryNumber!: string;
  public entryDate!: Date;
  public description!: string;
  public reference?: string;
  public sourceDocument?: string;
  public sourceType?: 'PURCHASE' | 'SALES' | 'PAYMENT' | 'RECEIPT' | 'ADJUSTMENT' | 'MANUAL';
  public totalDebit!: number;
  public totalCredit!: number;
  public status!: 'DRAFT' | 'POSTED' | 'REVERSED';
  public postedBy?: string;
  public postedAt?: Date;
  public reversedEntryId?: string;
  public fiscalYear!: number;
  public fiscalPeriod!: number;
  public createdBy!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

JournalEntry.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    entryNumber: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    entryDate: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    reference: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    sourceDocument: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    sourceType: {
      type: DataTypes.ENUM('PURCHASE', 'SALES', 'PAYMENT', 'RECEIPT', 'ADJUSTMENT', 'MANUAL'),
      allowNull: true
    },
    totalDebit: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00
    },
    totalCredit: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00
    },
    status: {
      type: DataTypes.ENUM('DRAFT', 'POSTED', 'REVERSED'),
      defaultValue: 'DRAFT'
    },
    postedBy: {
      type: DataTypes.UUID,
      allowNull: true
    },
    postedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    reversedEntryId: {
      type: DataTypes.UUID,
      allowNull: true
    },
    fiscalYear: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    fiscalPeriod: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'journal_entries',
    timestamps: true,
    indexes: [
      { fields: ['entryDate'] },
      { fields: ['status'] },
      { fields: ['fiscalYear', 'fiscalPeriod'] }
    ]
  }
);

// Journal Entry Line Model (Details)
export interface JournalEntryLineAttributes {
  id?: string;
  journalEntryId: string;
  accountId: string;
  description?: string;
  debitAmount: number;
  creditAmount: number;
  costCenter?: string;
  project?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class JournalEntryLine extends Model<JournalEntryLineAttributes> implements JournalEntryLineAttributes {
  public id!: string;
  public journalEntryId!: string;
  public accountId!: string;
  public description?: string;
  public debitAmount!: number;
  public creditAmount!: number;
  public costCenter?: string;
  public project?: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

JournalEntryLine.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    journalEntryId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'journal_entries',
        key: 'id'
      }
    },
    accountId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'chart_of_accounts',
        key: 'id'
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    debitAmount: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00
    },
    creditAmount: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00
    },
    costCenter: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    project: {
      type: DataTypes.STRING(20),
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'journal_entry_lines',
    timestamps: true
  }
);

// General Ledger Model (for running balances)
export interface GeneralLedgerAttributes {
  id?: string;
  accountId: string;
  journalEntryId: string;
  journalEntryLineId: string;
  transactionDate: Date;
  description: string;
  debitAmount: number;
  creditAmount: number;
  runningBalance: number;
  fiscalYear: number;
  fiscalPeriod: number;
  createdAt?: Date;
}

export class GeneralLedger extends Model<GeneralLedgerAttributes> implements GeneralLedgerAttributes {
  public id!: string;
  public accountId!: string;
  public journalEntryId!: string;
  public journalEntryLineId!: string;
  public transactionDate!: Date;
  public description!: string;
  public debitAmount!: number;
  public creditAmount!: number;
  public runningBalance!: number;
  public fiscalYear!: number;
  public fiscalPeriod!: number;
  public readonly createdAt!: Date;
}

GeneralLedger.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    accountId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'chart_of_accounts',
        key: 'id'
      }
    },
    journalEntryId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'journal_entries',
        key: 'id'
      }
    },
    journalEntryLineId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'journal_entry_lines',
        key: 'id'
      }
    },
    transactionDate: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    debitAmount: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00
    },
    creditAmount: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00
    },
    runningBalance: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00
    },
    fiscalYear: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    fiscalPeriod: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'general_ledger',
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ['accountId', 'transactionDate'] },
      { fields: ['fiscalYear', 'fiscalPeriod'] }
    ]
  }
);

// Tax Configuration Model
export interface TaxConfigurationAttributes {
  id?: string;
  taxCode: string;
  taxName: string;
  taxType: 'GST' | 'VAT' | 'SALES_TAX' | 'WITHHOLDING' | 'CUSTOM';
  rate: number;
  effectiveFrom: Date;
  effectiveTo?: Date;
  isActive: boolean;
  accountId: string;
  description?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class TaxConfiguration extends Model<TaxConfigurationAttributes> implements TaxConfigurationAttributes {
  public id!: string;
  public taxCode!: string;
  public taxName!: string;
  public taxType!: 'GST' | 'VAT' | 'SALES_TAX' | 'WITHHOLDING' | 'CUSTOM';
  public rate!: number;
  public effectiveFrom!: Date;
  public effectiveTo?: Date;
  public isActive!: boolean;
  public accountId!: string;
  public description?: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

TaxConfiguration.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    taxCode: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    taxName: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    taxType: {
      type: DataTypes.ENUM('GST', 'VAT', 'SALES_TAX', 'WITHHOLDING', 'CUSTOM'),
      allowNull: false
    },
    rate: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false
    },
    effectiveFrom: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    effectiveTo: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    accountId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'chart_of_accounts',
        key: 'id'
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'tax_configurations',
    timestamps: true
  }
);

// Fiscal Period Model
export interface FiscalPeriodAttributes {
  id?: string;
  fiscalYear: number;
  periodNumber: number;
  periodName: string;
  startDate: Date;
  endDate: Date;
  status: 'OPEN' | 'CLOSED' | 'LOCKED';
  closedBy?: string;
  closedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export class FiscalPeriod extends Model<FiscalPeriodAttributes> implements FiscalPeriodAttributes {
  public id!: string;
  public fiscalYear!: number;
  public periodNumber!: number;
  public periodName!: string;
  public startDate!: Date;
  public endDate!: Date;
  public status!: 'OPEN' | 'CLOSED' | 'LOCKED';
  public closedBy?: string;
  public closedAt?: Date;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

FiscalPeriod.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    fiscalYear: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    periodNumber: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    periodName: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    startDate: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    endDate: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('OPEN', 'CLOSED', 'LOCKED'),
      defaultValue: 'OPEN'
    },
    closedBy: {
      type: DataTypes.UUID,
      allowNull: true
    },
    closedAt: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'fiscal_periods',
    timestamps: true,
    indexes: [
      { fields: ['fiscalYear', 'periodNumber'], unique: true }
    ]
  }
);

// Payment Model
export interface PaymentAttributes {
  id?: string;
  paymentNumber: string;
  paymentDate: Date;
  paymentType: 'INCOMING' | 'OUTGOING';
  paymentMethod: 'CASH' | 'BANK_TRANSFER' | 'CHECK' | 'CREDIT_CARD' | 'OTHER';
  amount: number;
  currency: string;
  exchangeRate: number;
  partyType: 'CUSTOMER' | 'VENDOR' | 'EMPLOYEE';
  partyId: string;
  partyName: string;
  bankAccountId?: string;
  reference?: string;
  description?: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'FAILED';
  journalEntryId?: string;
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Payment extends Model<PaymentAttributes> implements PaymentAttributes {
  public id!: string;
  public paymentNumber!: string;
  public paymentDate!: Date;
  public paymentType!: 'INCOMING' | 'OUTGOING';
  public paymentMethod!: 'CASH' | 'BANK_TRANSFER' | 'CHECK' | 'CREDIT_CARD' | 'OTHER';
  public amount!: number;
  public currency!: string;
  public exchangeRate!: number;
  public partyType!: 'CUSTOMER' | 'VENDOR' | 'EMPLOYEE';
  public partyId!: string;
  public partyName!: string;
  public bankAccountId?: string;
  public reference?: string;
  public description?: string;
  public status!: 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'FAILED';
  public journalEntryId?: string;
  public createdBy!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Payment.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    paymentNumber: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    paymentDate: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    paymentType: {
      type: DataTypes.ENUM('INCOMING', 'OUTGOING'),
      allowNull: false
    },
    paymentMethod: {
      type: DataTypes.ENUM('CASH', 'BANK_TRANSFER', 'CHECK', 'CREDIT_CARD', 'OTHER'),
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING(3),
      defaultValue: 'INR'
    },
    exchangeRate: {
      type: DataTypes.DECIMAL(10, 6),
      defaultValue: 1.000000
    },
    partyType: {
      type: DataTypes.ENUM('CUSTOMER', 'VENDOR', 'EMPLOYEE'),
      allowNull: false
    },
    partyId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    partyName: {
      type: DataTypes.STRING(200),
      allowNull: false
    },
    bankAccountId: {
      type: DataTypes.UUID,
      allowNull: true
    },
    reference: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('PENDING', 'COMPLETED', 'CANCELLED', 'FAILED'),
      defaultValue: 'PENDING'
    },
    journalEntryId: {
      type: DataTypes.UUID,
      allowNull: true
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'payments',
    timestamps: true,
    indexes: [
      { fields: ['paymentDate'] },
      { fields: ['partyType', 'partyId'] },
      { fields: ['status'] }
    ]
  }
);

// Define associations
JournalEntry.hasMany(JournalEntryLine, { foreignKey: 'journalEntryId', as: 'lines' });
JournalEntryLine.belongsTo(JournalEntry, { foreignKey: 'journalEntryId' });
JournalEntryLine.belongsTo(ChartOfAccounts, { foreignKey: 'accountId', as: 'account' });
GeneralLedger.belongsTo(ChartOfAccounts, { foreignKey: 'accountId', as: 'account' });
GeneralLedger.belongsTo(JournalEntry, { foreignKey: 'journalEntryId' });
TaxConfiguration.belongsTo(ChartOfAccounts, { foreignKey: 'accountId', as: 'account' });

export { sequelize };
