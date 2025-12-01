import express, { Application, Request, Response, NextFunction, Router } from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

import { Customer, SalesOrder, Invoice } from './models/sales.model';

dotenv.config();

const app: Application = express();
const router = Router();

app.use(cors());
app.use(express.json());

const config = {
  port: parseInt(process.env.SALES_SERVICE_PORT || '3004', 10),
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/smarterp360_sales',
};

// Auth middleware
const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const userId = req.headers['x-user-id'] as string;
  if (!userId) {
    res.status(401).json({ status: 'error', message: 'Authentication required' });
    return;
  }
  (req as any).user = { userId };
  next();
};

// Code generators
const generateCustomerCode = async (): Promise<string> => {
  const count = await Customer.countDocuments();
  return `CUS${(count + 1).toString().padStart(6, '0')}`;
};

const generateOrderNumber = async (): Promise<string> => {
  const count = await SalesOrder.countDocuments();
  const date = new Date();
  return `SO${date.getFullYear()}${(count + 1).toString().padStart(6, '0')}`;
};

const generateInvoiceNumber = async (): Promise<string> => {
  const count = await Invoice.countDocuments();
  const date = new Date();
  return `INV${date.getFullYear()}${(count + 1).toString().padStart(6, '0')}`;
};

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'sales-service', timestamp: new Date().toISOString() });
});

// ==================== CUSTOMER ROUTES ====================

router.post('/customers', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const code = await generateCustomerCode();
    const customer = new Customer({
      ...req.body,
      code,
      createdBy: (req as any).user.userId,
    });
    await customer.save();
    res.status(201).json({ status: 'success', message: 'Customer created', data: { customer } });
  } catch (error) {
    next(error);
  }
});

router.get('/customers', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, category, search, page = 1, limit = 20 } = req.query;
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

    const total = await Customer.countDocuments(query);
    const customers = await Customer.find(query)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({ status: 'success', data: { customers, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) } });
  } catch (error) {
    next(error);
  }
});

router.get('/customers/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      res.status(404).json({ status: 'error', message: 'Customer not found' });
      return;
    }
    res.json({ status: 'success', data: { customer } });
  } catch (error) {
    next(error);
  }
});

router.put('/customers/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!customer) {
      res.status(404).json({ status: 'error', message: 'Customer not found' });
      return;
    }
    res.json({ status: 'success', message: 'Customer updated', data: { customer } });
  } catch (error) {
    next(error);
  }
});

// ==================== SALES ORDER ROUTES ====================

router.post('/orders', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orderNumber = await generateOrderNumber();
    const order = new SalesOrder({
      ...req.body,
      orderNumber,
      createdBy: (req as any).user.userId,
    });
    await order.save();
    res.status(201).json({ status: 'success', message: 'Order created', data: { order } });
  } catch (error) {
    next(error);
  }
});

router.get('/orders', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, customerId, fromDate, toDate, page = 1, limit = 20 } = req.query;
    const query: any = {};
    
    if (status) query.status = status;
    if (customerId) query.customerId = customerId;
    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) query.createdAt.$gte = new Date(fromDate as string);
      if (toDate) query.createdAt.$lte = new Date(toDate as string);
    }

    const total = await SalesOrder.countDocuments(query);
    const orders = await SalesOrder.find(query)
      .populate('customerId', 'code name email')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({ status: 'success', data: { orders, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) } });
  } catch (error) {
    next(error);
  }
});

router.get('/orders/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await SalesOrder.findById(req.params.id).populate('customerId');
    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }
    res.json({ status: 'success', data: { order } });
  } catch (error) {
    next(error);
  }
});

router.put('/orders/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await SalesOrder.findById(req.params.id);
    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }
    
    if (!['draft'].includes(order.status)) {
      res.status(400).json({ status: 'error', message: 'Cannot update order in current status' });
      return;
    }

    Object.assign(order, req.body);
    await order.save();
    res.json({ status: 'success', message: 'Order updated', data: { order } });
  } catch (error) {
    next(error);
  }
});

router.post('/orders/:id/confirm', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await SalesOrder.findById(req.params.id);
    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }
    
    if (order.status !== 'draft') {
      res.status(400).json({ status: 'error', message: 'Order already confirmed' });
      return;
    }

    order.status = 'confirmed';
    await order.save();

    // TODO: Emit event to reserve inventory
    res.json({ status: 'success', message: 'Order confirmed', data: { order } });
  } catch (error) {
    next(error);
  }
});

router.post('/orders/:id/ship', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await SalesOrder.findById(req.params.id);
    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }
    
    order.status = 'shipped';
    await order.save();
    res.json({ status: 'success', message: 'Order shipped', data: { order } });
  } catch (error) {
    next(error);
  }
});

router.post('/orders/:id/deliver', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await SalesOrder.findById(req.params.id);
    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }
    
    order.status = 'delivered';
    order.actualDeliveryDate = new Date();
    await order.save();
    res.json({ status: 'success', message: 'Order delivered', data: { order } });
  } catch (error) {
    next(error);
  }
});

// ==================== INVOICE ROUTES ====================

router.post('/invoices', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { salesOrderId } = req.body;
    const order = await SalesOrder.findById(salesOrderId);
    
    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }

    const invoiceNumber = await generateInvoiceNumber();
    const invoice = new Invoice({
      invoiceNumber,
      salesOrderId: order._id,
      customerId: order.customerId,
      items: order.items.map(item => ({
        description: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate,
        taxAmount: item.taxAmount,
        amount: item.totalPrice,
      })),
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      taxAmount: order.taxAmount,
      totalAmount: order.totalAmount,
      balanceAmount: order.totalAmount,
      dueDate: req.body.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      createdBy: (req as any).user.userId,
    });

    await invoice.save();
    res.status(201).json({ status: 'success', message: 'Invoice created', data: { invoice } });
  } catch (error) {
    next(error);
  }
});

router.get('/invoices', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, customerId, page = 1, limit = 20 } = req.query;
    const query: any = {};
    
    if (status) query.status = status;
    if (customerId) query.customerId = customerId;

    const total = await Invoice.countDocuments(query);
    const invoices = await Invoice.find(query)
      .populate('customerId', 'code name email')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({ status: 'success', data: { invoices, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) } });
  } catch (error) {
    next(error);
  }
});

router.get('/invoices/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('customerId')
      .populate('salesOrderId');
    if (!invoice) {
      res.status(404).json({ status: 'error', message: 'Invoice not found' });
      return;
    }
    res.json({ status: 'success', data: { invoice } });
  } catch (error) {
    next(error);
  }
});

router.post('/invoices/:id/payment', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      res.status(404).json({ status: 'error', message: 'Invoice not found' });
      return;
    }

    const { amount, method, referenceNumber, notes } = req.body;

    if (amount > invoice.balanceAmount) {
      res.status(400).json({ status: 'error', message: 'Payment amount exceeds balance' });
      return;
    }

    invoice.paymentHistory.push({
      amount,
      method,
      referenceNumber,
      date: new Date(),
      notes,
    });

    invoice.paidAmount += amount;
    invoice.balanceAmount -= amount;
    invoice.status = invoice.balanceAmount === 0 ? 'paid' : 'partial';

    await invoice.save();

    // Update order payment status
    await SalesOrder.findByIdAndUpdate(invoice.salesOrderId, {
      paymentStatus: invoice.status === 'paid' ? 'paid' : 'partial',
      paidAmount: invoice.paidAmount,
    });

    res.json({ status: 'success', message: 'Payment recorded', data: { invoice } });
  } catch (error) {
    next(error);
  }
});

// ==================== STATS ====================

router.get('/stats', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [totalCustomers, totalOrders, pendingOrders, totalInvoices, overdueInvoices] = await Promise.all([
      Customer.countDocuments({ status: 'active' }),
      SalesOrder.countDocuments(),
      SalesOrder.countDocuments({ status: { $in: ['confirmed', 'processing'] } }),
      Invoice.countDocuments(),
      Invoice.countDocuments({ status: 'overdue' }),
    ]);

    const salesValue = await SalesOrder.aggregate([
      { $match: { status: { $nin: ['cancelled', 'draft'] } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]);

    const receivables = await Invoice.aggregate([
      { $match: { status: { $in: ['sent', 'partial', 'overdue'] } } },
      { $group: { _id: null, total: { $sum: '$balanceAmount' } } },
    ]);

    res.json({
      status: 'success',
      data: {
        totalCustomers,
        totalOrders,
        pendingOrders,
        totalInvoices,
        overdueInvoices,
        totalSalesValue: salesValue[0]?.total || 0,
        totalReceivables: receivables[0]?.total || 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Mount routes
app.use('/api/sales', router);
app.use('/api', router);

// Error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ status: 'error', message: 'Internal server error' });
});

// Start server
const startServer = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('✅ Connected to MongoDB');
    app.listen(config.port, () => {
      console.log(`🚀 Sales Service started on port ${config.port}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
