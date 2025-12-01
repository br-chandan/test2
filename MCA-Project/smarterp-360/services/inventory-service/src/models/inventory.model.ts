import mongoose, { Document, Schema } from 'mongoose';

// Inventory Item interface
export interface IInventoryItem extends Document {
  _id: mongoose.Types.ObjectId;
  sku: string;
  name: string;
  description?: string;
  category: string;
  subcategory?: string;
  brand?: string;
  unit: string;
  quantity: number;
  reservedQuantity: number;
  reorderLevel: number;
  reorderQuantity: number;
  maxStock: number;
  minStock: number;
  unitPrice: number;
  costPrice: number;
  sellingPrice: number;
  taxRate: number;
  hsnCode?: string;
  barcode?: string;
  location: {
    warehouseId: string;
    zone?: string;
    rack?: string;
    shelf?: string;
    bin?: string;
  };
  status: 'active' | 'inactive' | 'discontinued';
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock' | 'overstock';
  batches: Array<{
    batchNumber: string;
    quantity: number;
    manufacturingDate?: Date;
    expiryDate?: Date;
    costPrice: number;
  }>;
  images: string[];
  specifications?: Record<string, any>;
  tags: string[];
  lastRestockedAt?: Date;
  lastSoldAt?: Date;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

// Inventory Item Schema
const inventoryItemSchema = new Schema<IInventoryItem>(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Name cannot exceed 200 characters'],
    },
    description: {
      type: String,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    subcategory: String,
    brand: String,
    unit: {
      type: String,
      required: true,
      default: 'pcs',
      enum: ['pcs', 'kg', 'g', 'l', 'ml', 'm', 'cm', 'ft', 'box', 'pack', 'unit'],
    },
    quantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    reservedQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    reorderLevel: {
      type: Number,
      required: true,
      default: 10,
      min: 0,
    },
    reorderQuantity: {
      type: Number,
      required: true,
      default: 50,
      min: 1,
    },
    maxStock: {
      type: Number,
      default: 1000,
    },
    minStock: {
      type: Number,
      default: 5,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    costPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    taxRate: {
      type: Number,
      default: 18,
      enum: [0, 5, 12, 18, 28],
    },
    hsnCode: String,
    barcode: {
      type: String,
      sparse: true,
      unique: true,
    },
    location: {
      warehouseId: { type: String, required: true },
      zone: String,
      rack: String,
      shelf: String,
      bin: String,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'discontinued'],
      default: 'active',
    },
    stockStatus: {
      type: String,
      enum: ['in_stock', 'low_stock', 'out_of_stock', 'overstock'],
      default: 'in_stock',
    },
    batches: [{
      batchNumber: { type: String, required: true },
      quantity: { type: Number, required: true, min: 0 },
      manufacturingDate: Date,
      expiryDate: Date,
      costPrice: { type: Number, required: true },
    }],
    images: [String],
    specifications: Schema.Types.Mixed,
    tags: [String],
    lastRestockedAt: Date,
    lastSoldAt: Date,
    createdBy: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id;
        ret.availableQuantity = ret.quantity - ret.reservedQuantity;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes
inventoryItemSchema.index({ sku: 1 });
inventoryItemSchema.index({ name: 'text', description: 'text' });
inventoryItemSchema.index({ category: 1, subcategory: 1 });
inventoryItemSchema.index({ 'location.warehouseId': 1 });
inventoryItemSchema.index({ status: 1, stockStatus: 1 });
inventoryItemSchema.index({ quantity: 1, reorderLevel: 1 });

// Virtual for available quantity
inventoryItemSchema.virtual('availableQuantity').get(function () {
  return this.quantity - this.reservedQuantity;
});

// Pre-save hook to update stock status
inventoryItemSchema.pre('save', function (next) {
  if (this.quantity <= 0) {
    this.stockStatus = 'out_of_stock';
  } else if (this.quantity <= this.reorderLevel) {
    this.stockStatus = 'low_stock';
  } else if (this.quantity >= this.maxStock) {
    this.stockStatus = 'overstock';
  } else {
    this.stockStatus = 'in_stock';
  }
  next();
});

export const InventoryItem = mongoose.model<IInventoryItem>('InventoryItem', inventoryItemSchema);

// Stock Movement Schema
export interface IStockMovement extends Document {
  _id: mongoose.Types.ObjectId;
  movementNumber: string;
  itemId: mongoose.Types.ObjectId;
  type: 'in' | 'out' | 'transfer' | 'adjustment' | 'return';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  fromWarehouse?: string;
  toWarehouse?: string;
  fromLocation?: {
    zone?: string;
    rack?: string;
    shelf?: string;
    bin?: string;
  };
  toLocation?: {
    zone?: string;
    rack?: string;
    shelf?: string;
    bin?: string;
  };
  referenceType: 'purchase' | 'sale' | 'return' | 'adjustment' | 'transfer' | 'damage' | 'expiry';
  referenceId?: string;
  referenceNumber?: string;
  batchNumber?: string;
  unitCost: number;
  totalCost: number;
  reason?: string;
  notes?: string;
  createdBy: string;
  createdAt: Date;
}

const stockMovementSchema = new Schema<IStockMovement>(
  {
    movementNumber: {
      type: String,
      required: true,
      unique: true,
    },
    itemId: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryItem',
      required: true,
    },
    type: {
      type: String,
      enum: ['in', 'out', 'transfer', 'adjustment', 'return'],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    previousQuantity: {
      type: Number,
      required: true,
    },
    newQuantity: {
      type: Number,
      required: true,
    },
    fromWarehouse: String,
    toWarehouse: String,
    fromLocation: {
      zone: String,
      rack: String,
      shelf: String,
      bin: String,
    },
    toLocation: {
      zone: String,
      rack: String,
      shelf: String,
      bin: String,
    },
    referenceType: {
      type: String,
      enum: ['purchase', 'sale', 'return', 'adjustment', 'transfer', 'damage', 'expiry'],
      required: true,
    },
    referenceId: String,
    referenceNumber: String,
    batchNumber: String,
    unitCost: {
      type: Number,
      required: true,
    },
    totalCost: {
      type: Number,
      required: true,
    },
    reason: String,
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

stockMovementSchema.index({ itemId: 1, createdAt: -1 });
stockMovementSchema.index({ type: 1 });
stockMovementSchema.index({ referenceType: 1, referenceId: 1 });

export const StockMovement = mongoose.model<IStockMovement>('StockMovement', stockMovementSchema);

// Warehouse Schema
export interface IWarehouse extends Document {
  _id: mongoose.Types.ObjectId;
  code: string;
  name: string;
  type: 'main' | 'distribution' | 'retail' | 'cold_storage';
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  contactPerson?: {
    name: string;
    email: string;
    phone: string;
  };
  capacity: number;
  currentUtilization: number;
  zones: Array<{
    code: string;
    name: string;
    type: string;
  }>;
  status: 'active' | 'inactive' | 'maintenance';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const warehouseSchema = new Schema<IWarehouse>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['main', 'distribution', 'retail', 'cold_storage'],
      default: 'main',
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, default: 'India' },
      postalCode: { type: String, required: true },
    },
    contactPerson: {
      name: String,
      email: String,
      phone: String,
    },
    capacity: {
      type: Number,
      required: true,
    },
    currentUtilization: {
      type: Number,
      default: 0,
    },
    zones: [{
      code: String,
      name: String,
      type: { type: String, enum: ['general', 'cold', 'hazardous', 'fragile'] },
    }],
    status: {
      type: String,
      enum: ['active', 'inactive', 'maintenance'],
      default: 'active',
    },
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

export const Warehouse = mongoose.model<IWarehouse>('Warehouse', warehouseSchema);

export default { InventoryItem, StockMovement, Warehouse };
