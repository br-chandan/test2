import mongoose, { Document, Schema } from 'mongoose';

// Purchase Order Item interface
export interface IPOItem {
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  receivedQuantity: number;
  unit: string;
  taxRate: number;
  taxAmount: number;
  discount: number;
  specifications?: string;
}

// Purchase Order interface
export interface IPurchaseOrder extends Document {
  _id: mongoose.Types.ObjectId;
  poNumber: string;
  vendorId: mongoose.Types.ObjectId;
  requisitionId?: mongoose.Types.ObjectId;
  items: IPOItem[];
  status: 'draft' | 'pending_approval' | 'approved' | 'sent' | 'partial' | 'completed' | 'cancelled';
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  currency: string;
  expectedDeliveryDate: Date;
  actualDeliveryDate?: Date;
  paymentTerms: string;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  billingAddress: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  notes?: string;
  internalNotes?: string;
  termsAndConditions?: string;
  attachments: Array<{
    name: string;
    url: string;
    type: string;
  }>;
  approvalHistory: Array<{
    action: string;
    userId: string;
    userName: string;
    timestamp: Date;
    comments?: string;
  }>;
  approvedBy?: string;
  approvedAt?: Date;
  sentAt?: Date;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

// Purchase Order Schema
const purchaseOrderSchema = new Schema<IPurchaseOrder>(
  {
    poNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Vendor is required'],
    },
    requisitionId: {
      type: Schema.Types.ObjectId,
      ref: 'PurchaseRequisition',
    },
    items: [{
      productId: { type: String, required: true },
      productName: { type: String, required: true },
      productCode: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1 },
      unitPrice: { type: Number, required: true, min: 0 },
      totalPrice: { type: Number, required: true, min: 0 },
      receivedQuantity: { type: Number, default: 0, min: 0 },
      unit: { type: String, required: true, default: 'pcs' },
      taxRate: { type: Number, default: 18 },
      taxAmount: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      specifications: String,
    }],
    status: {
      type: String,
      enum: ['draft', 'pending_approval', 'approved', 'sent', 'partial', 'completed', 'cancelled'],
      default: 'draft',
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR', 'GBP'],
    },
    expectedDeliveryDate: {
      type: Date,
      required: true,
    },
    actualDeliveryDate: Date,
    paymentTerms: {
      type: String,
      required: true,
      enum: ['immediate', 'net_15', 'net_30', 'net_45', 'net_60', 'net_90'],
      default: 'net_30',
    },
    shippingAddress: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, required: true, default: 'India' },
      postalCode: { type: String, required: true },
    },
    billingAddress: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, required: true, default: 'India' },
      postalCode: { type: String, required: true },
    },
    notes: String,
    internalNotes: String,
    termsAndConditions: String,
    attachments: [{
      name: String,
      url: String,
      type: String,
    }],
    approvalHistory: [{
      action: { type: String, required: true },
      userId: { type: String, required: true },
      userName: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
      comments: String,
    }],
    approvedBy: String,
    approvedAt: Date,
    sentAt: Date,
    createdBy: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes
purchaseOrderSchema.index({ poNumber: 1 });
purchaseOrderSchema.index({ vendorId: 1 });
purchaseOrderSchema.index({ status: 1 });
purchaseOrderSchema.index({ createdAt: -1 });
purchaseOrderSchema.index({ expectedDeliveryDate: 1 });
purchaseOrderSchema.index({ totalAmount: 1 });

// Pre-save hook to calculate totals
purchaseOrderSchema.pre('save', function (next) {
  // Calculate item totals
  this.items.forEach(item => {
    item.totalPrice = item.quantity * item.unitPrice;
    item.taxAmount = (item.totalPrice * item.taxRate) / 100;
  });

  // Calculate order totals
  this.subtotal = this.items.reduce((sum, item) => sum + item.totalPrice, 0);
  this.taxAmount = this.items.reduce((sum, item) => sum + item.taxAmount, 0);
  this.totalAmount = this.subtotal + this.taxAmount - this.discountAmount;

  next();
});

export const PurchaseOrder = mongoose.model<IPurchaseOrder>('PurchaseOrder', purchaseOrderSchema);
export default PurchaseOrder;
