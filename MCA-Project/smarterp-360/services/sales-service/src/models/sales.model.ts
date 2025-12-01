import mongoose, { Document, Schema } from 'mongoose';

// Customer interface
export interface ICustomer extends Document {
  _id: mongoose.Types.ObjectId;
  code: string;
  name: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  type: 'individual' | 'business';
  companyName?: string;
  gstNumber?: string;
  panNumber?: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  billingAddress?: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  category: 'regular' | 'premium' | 'vip';
  creditLimit: number;
  outstandingBalance: number;
  paymentTerms: string;
  status: 'active' | 'inactive' | 'blocked';
  notes?: string;
  tags: string[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<ICustomer>(
  {
    code: { type: String, required: true, unique: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    alternatePhone: String,
    type: { type: String, enum: ['individual', 'business'], default: 'individual' },
    companyName: String,
    gstNumber: String,
    panNumber: String,
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, default: 'India' },
      postalCode: { type: String, required: true },
    },
    billingAddress: {
      street: String,
      city: String,
      state: String,
      country: String,
      postalCode: String,
    },
    category: { type: String, enum: ['regular', 'premium', 'vip'], default: 'regular' },
    creditLimit: { type: Number, default: 0 },
    outstandingBalance: { type: Number, default: 0 },
    paymentTerms: { type: String, default: 'immediate' },
    status: { type: String, enum: ['active', 'inactive', 'blocked'], default: 'active' },
    notes: String,
    tags: [String],
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);

customerSchema.index({ code: 1 });
customerSchema.index({ name: 'text', email: 'text' });
customerSchema.index({ status: 1 });

export const Customer = mongoose.model<ICustomer>('Customer', customerSchema);

// Sales Order interface
export interface ISalesOrder extends Document {
  _id: mongoose.Types.ObjectId;
  orderNumber: string;
  customerId: mongoose.Types.ObjectId;
  quotationId?: mongoose.Types.ObjectId;
  items: Array<{
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    discount: number;
    taxRate: number;
    taxAmount: number;
    totalPrice: number;
  }>;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingCharges: number;
  totalAmount: number;
  currency: string;
  status: 'draft' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';
  paymentStatus: 'pending' | 'partial' | 'paid' | 'refunded';
  paidAmount: number;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  expectedDeliveryDate?: Date;
  actualDeliveryDate?: Date;
  notes?: string;
  internalNotes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const salesOrderSchema = new Schema<ISalesOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    quotationId: { type: Schema.Types.ObjectId, ref: 'SalesQuotation' },
    items: [{
      productId: { type: String, required: true },
      productName: { type: String, required: true },
      sku: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1 },
      unitPrice: { type: Number, required: true },
      discount: { type: Number, default: 0 },
      taxRate: { type: Number, default: 18 },
      taxAmount: { type: Number, default: 0 },
      totalPrice: { type: Number, required: true },
    }],
    subtotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    shippingCharges: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['draft', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'],
      default: 'draft',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'partial', 'paid', 'refunded'],
      default: 'pending',
    },
    paidAmount: { type: Number, default: 0 },
    shippingAddress: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, default: 'India' },
      postalCode: { type: String, required: true },
    },
    expectedDeliveryDate: Date,
    actualDeliveryDate: Date,
    notes: String,
    internalNotes: String,
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);

salesOrderSchema.index({ orderNumber: 1 });
salesOrderSchema.index({ customerId: 1 });
salesOrderSchema.index({ status: 1 });
salesOrderSchema.index({ createdAt: -1 });

// Calculate totals before save
salesOrderSchema.pre('save', function (next) {
  this.items.forEach(item => {
    item.taxAmount = (item.unitPrice * item.quantity * item.taxRate) / 100;
    item.totalPrice = (item.unitPrice * item.quantity) - item.discount + item.taxAmount;
  });
  
  this.subtotal = this.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  this.taxAmount = this.items.reduce((sum, item) => sum + item.taxAmount, 0);
  this.totalAmount = this.subtotal - this.discountAmount + this.taxAmount + this.shippingCharges;
  
  next();
});

export const SalesOrder = mongoose.model<ISalesOrder>('SalesOrder', salesOrderSchema);

// Invoice interface
export interface IInvoice extends Document {
  _id: mongoose.Types.ObjectId;
  invoiceNumber: string;
  salesOrderId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
    taxAmount: number;
    amount: number;
  }>;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  dueDate: Date;
  status: 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'cancelled';
  paymentHistory: Array<{
    amount: number;
    method: string;
    referenceNumber?: string;
    date: Date;
    notes?: string;
  }>;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const invoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    salesOrderId: { type: Schema.Types.ObjectId, ref: 'SalesOrder', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    items: [{
      description: { type: String, required: true },
      quantity: { type: Number, required: true },
      unitPrice: { type: Number, required: true },
      taxRate: { type: Number, default: 18 },
      taxAmount: { type: Number, default: 0 },
      amount: { type: Number, required: true },
    }],
    subtotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    balanceAmount: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['draft', 'sent', 'partial', 'paid', 'overdue', 'cancelled'],
      default: 'draft',
    },
    paymentHistory: [{
      amount: Number,
      method: String,
      referenceNumber: String,
      date: Date,
      notes: String,
    }],
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);

invoiceSchema.index({ invoiceNumber: 1 });
invoiceSchema.index({ customerId: 1 });
invoiceSchema.index({ status: 1 });
invoiceSchema.index({ dueDate: 1 });

export const Invoice = mongoose.model<IInvoice>('Invoice', invoiceSchema);

export default { Customer, SalesOrder, Invoice };
