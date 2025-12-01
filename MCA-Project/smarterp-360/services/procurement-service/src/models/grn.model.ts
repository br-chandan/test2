import mongoose, { Document, Schema } from 'mongoose';

// GRN Item interface
export interface IGRNItem {
  productId: string;
  productName: string;
  productCode: string;
  orderedQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  unit: string;
  unitPrice: number;
  batchNumber?: string;
  expiryDate?: Date;
  condition: 'good' | 'damaged' | 'defective';
  rejectionReason?: string;
  inspectionNotes?: string;
}

// Goods Receipt Note interface
export interface IGoodsReceiptNote extends Document {
  _id: mongoose.Types.ObjectId;
  grnNumber: string;
  purchaseOrderId: mongoose.Types.ObjectId;
  vendorId: mongoose.Types.ObjectId;
  items: IGRNItem[];
  receivedDate: Date;
  warehouseId: string;
  status: 'pending' | 'inspected' | 'accepted' | 'partial' | 'rejected';
  qualityCheckStatus: 'pending' | 'passed' | 'failed';
  deliveryNote?: string;
  invoiceNumber?: string;
  invoiceDate?: Date;
  transportDetails?: {
    vehicleNumber?: string;
    driverName?: string;
    driverPhone?: string;
    lrNumber?: string;
  };
  attachments: Array<{
    name: string;
    url: string;
    type: string;
  }>;
  inspectedBy?: string;
  inspectedAt?: Date;
  acceptedBy?: string;
  acceptedAt?: Date;
  notes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

// Goods Receipt Note Schema
const goodsReceiptNoteSchema = new Schema<IGoodsReceiptNote>(
  {
    grnNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    purchaseOrderId: {
      type: Schema.Types.ObjectId,
      ref: 'PurchaseOrder',
      required: [true, 'Purchase Order is required'],
    },
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Vendor is required'],
    },
    items: [{
      productId: { type: String, required: true },
      productName: { type: String, required: true },
      productCode: { type: String, required: true },
      orderedQuantity: { type: Number, required: true, min: 0 },
      receivedQuantity: { type: Number, required: true, min: 0 },
      acceptedQuantity: { type: Number, default: 0, min: 0 },
      rejectedQuantity: { type: Number, default: 0, min: 0 },
      unit: { type: String, required: true, default: 'pcs' },
      unitPrice: { type: Number, required: true, min: 0 },
      batchNumber: String,
      expiryDate: Date,
      condition: {
        type: String,
        enum: ['good', 'damaged', 'defective'],
        default: 'good',
      },
      rejectionReason: String,
      inspectionNotes: String,
    }],
    receivedDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    warehouseId: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'inspected', 'accepted', 'partial', 'rejected'],
      default: 'pending',
    },
    qualityCheckStatus: {
      type: String,
      enum: ['pending', 'passed', 'failed'],
      default: 'pending',
    },
    deliveryNote: String,
    invoiceNumber: String,
    invoiceDate: Date,
    transportDetails: {
      vehicleNumber: String,
      driverName: String,
      driverPhone: String,
      lrNumber: String,
    },
    attachments: [{
      name: String,
      url: String,
      type: String,
    }],
    inspectedBy: String,
    inspectedAt: Date,
    acceptedBy: String,
    acceptedAt: Date,
    notes: String,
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
goodsReceiptNoteSchema.index({ grnNumber: 1 });
goodsReceiptNoteSchema.index({ purchaseOrderId: 1 });
goodsReceiptNoteSchema.index({ vendorId: 1 });
goodsReceiptNoteSchema.index({ status: 1 });
goodsReceiptNoteSchema.index({ receivedDate: -1 });
goodsReceiptNoteSchema.index({ warehouseId: 1 });

export const GoodsReceiptNote = mongoose.model<IGoodsReceiptNote>('GoodsReceiptNote', goodsReceiptNoteSchema);
export default GoodsReceiptNote;
