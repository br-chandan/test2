import mongoose, { Document, Schema } from 'mongoose';

// Vendor interface
export interface IVendor extends Document {
  _id: mongoose.Types.ObjectId;
  code: string;
  name: string;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  taxId?: string;
  gstNumber?: string;
  panNumber?: string;
  category: string;
  rating: number;
  status: 'active' | 'inactive' | 'blocked';
  paymentTerms: string;
  bankDetails?: {
    bankName: string;
    accountNumber: string;
    ifscCode: string;
  };
  contactPerson?: {
    name: string;
    email: string;
    phone: string;
  };
  documents: Array<{
    name: string;
    url: string;
    type: string;
  }>;
  notes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

// Vendor Schema
const vendorSchema = new Schema<IVendor>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Vendor name is required'],
      trim: true,
      maxlength: [200, 'Vendor name cannot exceed 200 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      trim: true,
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, required: true, default: 'India' },
      postalCode: { type: String, required: true },
    },
    taxId: { type: String, trim: true },
    gstNumber: {
      type: String,
      trim: true,
      match: [/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GST number'],
    },
    panNumber: {
      type: String,
      trim: true,
      uppercase: true,
      match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN number'],
    },
    category: {
      type: String,
      required: true,
      enum: ['raw_materials', 'equipment', 'services', 'consumables', 'packaging', 'other'],
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'blocked'],
      default: 'active',
    },
    paymentTerms: {
      type: String,
      required: true,
      enum: ['immediate', 'net_15', 'net_30', 'net_45', 'net_60', 'net_90'],
      default: 'net_30',
    },
    bankDetails: {
      bankName: String,
      accountNumber: String,
      ifscCode: String,
    },
    contactPerson: {
      name: String,
      email: String,
      phone: String,
    },
    documents: [{
      name: String,
      url: String,
      type: String,
    }],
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
vendorSchema.index({ code: 1 });
vendorSchema.index({ name: 'text' });
vendorSchema.index({ status: 1 });
vendorSchema.index({ category: 1 });

export const Vendor = mongoose.model<IVendor>('Vendor', vendorSchema);
export default Vendor;
