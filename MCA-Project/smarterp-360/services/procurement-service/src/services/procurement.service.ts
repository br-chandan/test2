import { Vendor, IVendor } from '../models/vendor.model';
import { PurchaseOrder, IPurchaseOrder } from '../models/purchaseOrder.model';
import { GoodsReceiptNote, IGoodsReceiptNote } from '../models/grn.model';
import { eventEmitter } from '../events/eventEmitter';

// Generate unique codes
const generateVendorCode = async (): Promise<string> => {
  const count = await Vendor.countDocuments();
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  return `VND${year}${month}${(count + 1).toString().padStart(5, '0')}`;
};

const generatePONumber = async (): Promise<string> => {
  const count = await PurchaseOrder.countDocuments();
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  return `PO${year}${month}${(count + 1).toString().padStart(6, '0')}`;
};

const generateGRNNumber = async (): Promise<string> => {
  const count = await GoodsReceiptNote.countDocuments();
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  return `GRN${year}${month}${(count + 1).toString().padStart(6, '0')}`;
};

/**
 * Procurement Service - Handles vendor, PO, and GRN operations
 */
export class ProcurementService {
  // ==================== VENDOR OPERATIONS ====================

  async createVendor(data: Partial<IVendor>, userId: string): Promise<IVendor> {
    const code = await generateVendorCode();
    
    const vendor = new Vendor({
      ...data,
      code,
      createdBy: userId,
    });

    await vendor.save();

    // Emit event
    eventEmitter.emit('vendor.created', { vendor, userId });

    return vendor;
  }

  async getVendors(filters: {
    status?: string;
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<{ vendors: IVendor[]; total: number; page: number; totalPages: number }> {
    const {
      status,
      category,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;

    const query: any = {};

    if (status) query.status = status;
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Vendor.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    const vendors = await Vendor.find(query)
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return { vendors, total, page, totalPages };
  }

  async getVendorById(id: string): Promise<IVendor | null> {
    return Vendor.findById(id);
  }

  async updateVendor(id: string, data: Partial<IVendor>, userId: string): Promise<IVendor | null> {
    const vendor = await Vendor.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    
    if (vendor) {
      eventEmitter.emit('vendor.updated', { vendor, userId });
    }

    return vendor;
  }

  async deleteVendor(id: string): Promise<boolean> {
    const result = await Vendor.findByIdAndDelete(id);
    return !!result;
  }

  // ==================== PURCHASE ORDER OPERATIONS ====================

  async createPurchaseOrder(data: Partial<IPurchaseOrder>, userId: string): Promise<IPurchaseOrder> {
    const poNumber = await generatePONumber();
    
    // Validate vendor exists
    const vendor = await Vendor.findById(data.vendorId);
    if (!vendor) {
      throw new Error('Vendor not found');
    }

    if (vendor.status !== 'active') {
      throw new Error('Cannot create PO for inactive vendor');
    }

    const purchaseOrder = new PurchaseOrder({
      ...data,
      poNumber,
      createdBy: userId,
      approvalHistory: [{
        action: 'created',
        userId,
        userName: 'System', // Should be fetched from user service
        timestamp: new Date(),
      }],
    });

    await purchaseOrder.save();

    // Emit event
    eventEmitter.emit('purchaseOrder.created', { purchaseOrder, userId });

    return purchaseOrder;
  }

  async getPurchaseOrders(filters: {
    status?: string;
    vendorId?: string;
    fromDate?: Date;
    toDate?: Date;
    minAmount?: number;
    maxAmount?: number;
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<{ orders: IPurchaseOrder[]; total: number; page: number; totalPages: number }> {
    const {
      status,
      vendorId,
      fromDate,
      toDate,
      minAmount,
      maxAmount,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;

    const query: any = {};

    if (status) query.status = status;
    if (vendorId) query.vendorId = vendorId;
    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) query.createdAt.$gte = fromDate;
      if (toDate) query.createdAt.$lte = toDate;
    }
    if (minAmount || maxAmount) {
      query.totalAmount = {};
      if (minAmount) query.totalAmount.$gte = minAmount;
      if (maxAmount) query.totalAmount.$lte = maxAmount;
    }
    if (search) {
      query.$or = [
        { poNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await PurchaseOrder.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    const orders = await PurchaseOrder.find(query)
      .populate('vendorId', 'code name email')
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return { orders, total, page, totalPages };
  }

  async getPurchaseOrderById(id: string): Promise<IPurchaseOrder | null> {
    return PurchaseOrder.findById(id).populate('vendorId');
  }

  async updatePurchaseOrder(id: string, data: Partial<IPurchaseOrder>, userId: string): Promise<IPurchaseOrder | null> {
    const po = await PurchaseOrder.findById(id);
    
    if (!po) return null;
    
    // Can only update draft or pending POs
    if (!['draft', 'pending_approval'].includes(po.status)) {
      throw new Error('Cannot update PO in current status');
    }

    const updated = await PurchaseOrder.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    
    if (updated) {
      eventEmitter.emit('purchaseOrder.updated', { purchaseOrder: updated, userId });
    }

    return updated;
  }

  async approvePurchaseOrder(id: string, userId: string, comments?: string): Promise<IPurchaseOrder | null> {
    const po = await PurchaseOrder.findById(id);
    
    if (!po) return null;
    
    if (po.status !== 'pending_approval') {
      throw new Error('PO is not pending approval');
    }

    po.status = 'approved';
    po.approvedBy = userId;
    po.approvedAt = new Date();
    po.approvalHistory.push({
      action: 'approved',
      userId,
      userName: 'Approver', // Should be fetched from user service
      timestamp: new Date(),
      comments,
    });

    await po.save();

    // Emit event
    eventEmitter.emit('purchaseOrder.approved', { purchaseOrder: po, userId });

    return po;
  }

  async rejectPurchaseOrder(id: string, userId: string, reason: string): Promise<IPurchaseOrder | null> {
    const po = await PurchaseOrder.findById(id);
    
    if (!po) return null;
    
    if (po.status !== 'pending_approval') {
      throw new Error('PO is not pending approval');
    }

    po.status = 'cancelled';
    po.approvalHistory.push({
      action: 'rejected',
      userId,
      userName: 'Approver',
      timestamp: new Date(),
      comments: reason,
    });

    await po.save();

    // Emit event
    eventEmitter.emit('purchaseOrder.rejected', { purchaseOrder: po, userId, reason });

    return po;
  }

  async submitForApproval(id: string, userId: string): Promise<IPurchaseOrder | null> {
    const po = await PurchaseOrder.findById(id);
    
    if (!po) return null;
    
    if (po.status !== 'draft') {
      throw new Error('Only draft POs can be submitted for approval');
    }

    po.status = 'pending_approval';
    po.approvalHistory.push({
      action: 'submitted_for_approval',
      userId,
      userName: 'Submitter',
      timestamp: new Date(),
    });

    await po.save();

    return po;
  }

  // ==================== GOODS RECEIPT NOTE OPERATIONS ====================

  async createGoodsReceiptNote(data: Partial<IGoodsReceiptNote>, userId: string): Promise<IGoodsReceiptNote> {
    const grnNumber = await generateGRNNumber();
    
    // Validate PO exists and is approved
    const po = await PurchaseOrder.findById(data.purchaseOrderId);
    if (!po) {
      throw new Error('Purchase Order not found');
    }

    if (!['approved', 'sent', 'partial'].includes(po.status)) {
      throw new Error('Cannot create GRN for PO in current status');
    }

    const grn = new GoodsReceiptNote({
      ...data,
      grnNumber,
      vendorId: po.vendorId,
      createdBy: userId,
    });

    await grn.save();

    // Update PO received quantities
    await this.updatePOReceivedQuantities(po._id.toString(), grn.items);

    // Emit event
    eventEmitter.emit('grn.created', { grn, purchaseOrder: po, userId });

    return grn;
  }

  async getGoodsReceiptNotes(filters: {
    status?: string;
    vendorId?: string;
    purchaseOrderId?: string;
    warehouseId?: string;
    fromDate?: Date;
    toDate?: Date;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<{ grns: IGoodsReceiptNote[]; total: number; page: number; totalPages: number }> {
    const {
      status,
      vendorId,
      purchaseOrderId,
      warehouseId,
      fromDate,
      toDate,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;

    const query: any = {};

    if (status) query.status = status;
    if (vendorId) query.vendorId = vendorId;
    if (purchaseOrderId) query.purchaseOrderId = purchaseOrderId;
    if (warehouseId) query.warehouseId = warehouseId;
    if (fromDate || toDate) {
      query.receivedDate = {};
      if (fromDate) query.receivedDate.$gte = fromDate;
      if (toDate) query.receivedDate.$lte = toDate;
    }

    const total = await GoodsReceiptNote.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    const grns = await GoodsReceiptNote.find(query)
      .populate('vendorId', 'code name')
      .populate('purchaseOrderId', 'poNumber')
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return { grns, total, page, totalPages };
  }

  async getGRNById(id: string): Promise<IGoodsReceiptNote | null> {
    return GoodsReceiptNote.findById(id)
      .populate('vendorId')
      .populate('purchaseOrderId');
  }

  async acceptGRN(id: string, userId: string): Promise<IGoodsReceiptNote | null> {
    const grn = await GoodsReceiptNote.findById(id);
    
    if (!grn) return null;
    
    if (grn.status !== 'inspected') {
      throw new Error('GRN must be inspected before acceptance');
    }

    grn.status = 'accepted';
    grn.acceptedBy = userId;
    grn.acceptedAt = new Date();

    await grn.save();

    // Emit event to update inventory
    eventEmitter.emit('grn.accepted', { grn, userId });

    return grn;
  }

  async inspectGRN(id: string, items: any[], userId: string): Promise<IGoodsReceiptNote | null> {
    const grn = await GoodsReceiptNote.findById(id);
    
    if (!grn) return null;
    
    if (grn.status !== 'pending') {
      throw new Error('GRN is already inspected');
    }

    // Update item inspection details
    grn.items = items;
    grn.status = 'inspected';
    grn.qualityCheckStatus = items.every(item => item.condition === 'good') ? 'passed' : 'failed';
    grn.inspectedBy = userId;
    grn.inspectedAt = new Date();

    await grn.save();

    // Emit event
    eventEmitter.emit('grn.inspected', { grn, userId });

    return grn;
  }

  // Helper method to update PO received quantities
  private async updatePOReceivedQuantities(poId: string, grnItems: any[]): Promise<void> {
    const po = await PurchaseOrder.findById(poId);
    if (!po) return;

    grnItems.forEach(grnItem => {
      const poItem = po.items.find(item => item.productId === grnItem.productId);
      if (poItem) {
        poItem.receivedQuantity += grnItem.receivedQuantity;
      }
    });

    // Check if all items are fully received
    const allReceived = po.items.every(item => item.receivedQuantity >= item.quantity);
    const partiallyReceived = po.items.some(item => item.receivedQuantity > 0);

    if (allReceived) {
      po.status = 'completed';
      po.actualDeliveryDate = new Date();
    } else if (partiallyReceived) {
      po.status = 'partial';
    }

    await po.save();
  }

  // ==================== ANALYTICS & REPORTS ====================

  async getProcurementStats(): Promise<any> {
    const [
      totalVendors,
      activeVendors,
      totalPOs,
      pendingPOs,
      completedPOs,
      totalGRNs,
    ] = await Promise.all([
      Vendor.countDocuments(),
      Vendor.countDocuments({ status: 'active' }),
      PurchaseOrder.countDocuments(),
      PurchaseOrder.countDocuments({ status: { $in: ['pending_approval', 'approved', 'sent'] } }),
      PurchaseOrder.countDocuments({ status: 'completed' }),
      GoodsReceiptNote.countDocuments(),
    ]);

    // Calculate total PO value
    const poValueAgg = await PurchaseOrder.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]);

    const totalPOValue = poValueAgg[0]?.total || 0;

    return {
      vendors: {
        total: totalVendors,
        active: activeVendors,
      },
      purchaseOrders: {
        total: totalPOs,
        pending: pendingPOs,
        completed: completedPOs,
        totalValue: totalPOValue,
      },
      goodsReceipts: {
        total: totalGRNs,
      },
    };
  }
}

export const procurementService = new ProcurementService();
export default procurementService;
