import express, { Application, Request, Response, NextFunction, Router } from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { body } from 'express-validator';
import dotenv from 'dotenv';

import { InventoryItem, StockMovement, Warehouse } from './models/inventory.model';

dotenv.config();

const app: Application = express();
const router = Router();

app.use(cors());
app.use(express.json());

const config = {
  port: parseInt(process.env.INVENTORY_SERVICE_PORT || '3003', 10),
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/smarterp360_inventory',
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

// Generate SKU
const generateSKU = async (category: string): Promise<string> => {
  const count = await InventoryItem.countDocuments();
  const prefix = category.substring(0, 3).toUpperCase();
  return `${prefix}${(count + 1).toString().padStart(6, '0')}`;
};

// Generate movement number
const generateMovementNumber = async (): Promise<string> => {
  const count = await StockMovement.countDocuments();
  const date = new Date();
  return `MOV${date.getFullYear()}${(count + 1).toString().padStart(8, '0')}`;
};

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'inventory-service', timestamp: new Date().toISOString() });
});

// ==================== INVENTORY ITEM ROUTES ====================

router.post('/items', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sku = req.body.sku || await generateSKU(req.body.category);
    const item = new InventoryItem({
      ...req.body,
      sku,
      createdBy: (req as any).user.userId,
    });
    await item.save();

    res.status(201).json({
      status: 'success',
      message: 'Inventory item created',
      data: { item },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/items', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      category,
      status,
      stockStatus,
      warehouseId,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const query: any = {};
    if (category) query.category = category;
    if (status) query.status = status;
    if (stockStatus) query.stockStatus = stockStatus;
    if (warehouseId) query['location.warehouseId'] = warehouseId;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await InventoryItem.countDocuments(query);
    const items = await InventoryItem.find(query)
      .sort({ [sortBy as string]: sortOrder === 'asc' ? 1 : -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({
      status: 'success',
      data: {
        items,
        total,
        page: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/items/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const item = await InventoryItem.findById(req.params.id);
    if (!item) {
      res.status(404).json({ status: 'error', message: 'Item not found' });
      return;
    }
    res.json({ status: 'success', data: { item }, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

router.put('/items/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const item = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) {
      res.status(404).json({ status: 'error', message: 'Item not found' });
      return;
    }
    res.json({ status: 'success', message: 'Item updated', data: { item }, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// Stock adjustment
router.post('/items/:id/adjust', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { quantity, type, reason, notes, batchNumber } = req.body;
    const item = await InventoryItem.findById(req.params.id);
    
    if (!item) {
      res.status(404).json({ status: 'error', message: 'Item not found' });
      return;
    }

    const previousQuantity = item.quantity;
    const newQuantity = type === 'in' ? previousQuantity + quantity : previousQuantity - quantity;
    
    if (newQuantity < 0) {
      res.status(400).json({ status: 'error', message: 'Insufficient stock' });
      return;
    }

    // Create stock movement record
    const movement = new StockMovement({
      movementNumber: await generateMovementNumber(),
      itemId: item._id,
      type: type === 'in' ? 'in' : 'out',
      quantity,
      previousQuantity,
      newQuantity,
      referenceType: 'adjustment',
      batchNumber,
      unitCost: item.costPrice,
      totalCost: quantity * item.costPrice,
      reason,
      notes,
      createdBy: (req as any).user.userId,
    });

    item.quantity = newQuantity;
    if (type === 'in') {
      item.lastRestockedAt = new Date();
    }

    await Promise.all([item.save(), movement.save()]);

    res.json({
      status: 'success',
      message: 'Stock adjusted successfully',
      data: { item, movement },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Stock transfer
router.post('/transfer', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { itemId, quantity, fromWarehouse, toWarehouse, notes } = req.body;
    const item = await InventoryItem.findById(itemId);
    
    if (!item) {
      res.status(404).json({ status: 'error', message: 'Item not found' });
      return;
    }

    if (item.quantity < quantity) {
      res.status(400).json({ status: 'error', message: 'Insufficient stock for transfer' });
      return;
    }

    // Create transfer movement
    const movement = new StockMovement({
      movementNumber: await generateMovementNumber(),
      itemId: item._id,
      type: 'transfer',
      quantity,
      previousQuantity: item.quantity,
      newQuantity: item.quantity, // Stays same for transfer between warehouses
      fromWarehouse,
      toWarehouse,
      referenceType: 'transfer',
      unitCost: item.costPrice,
      totalCost: quantity * item.costPrice,
      notes,
      createdBy: (req as any).user.userId,
    });

    await movement.save();

    res.json({
      status: 'success',
      message: 'Stock transfer initiated',
      data: { movement },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Low stock alerts
router.get('/alerts/low-stock', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await InventoryItem.find({
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
      status: 'active',
    }).sort({ quantity: 1 });

    res.json({
      status: 'success',
      data: {
        items,
        count: items.length,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Stock movements history
router.get('/movements', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { itemId, type, referenceType, fromDate, toDate, page = 1, limit = 50 } = req.query;
    
    const query: any = {};
    if (itemId) query.itemId = itemId;
    if (type) query.type = type;
    if (referenceType) query.referenceType = referenceType;
    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) query.createdAt.$gte = new Date(fromDate as string);
      if (toDate) query.createdAt.$lte = new Date(toDate as string);
    }

    const total = await StockMovement.countDocuments(query);
    const movements = await StockMovement.find(query)
      .populate('itemId', 'sku name')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({
      status: 'success',
      data: { movements, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// ==================== WAREHOUSE ROUTES ====================

router.post('/warehouses', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const warehouse = new Warehouse({
      ...req.body,
      createdBy: (req as any).user.userId,
    });
    await warehouse.save();

    res.status(201).json({
      status: 'success',
      message: 'Warehouse created',
      data: { warehouse },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/warehouses', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const warehouses = await Warehouse.find({ status: { $ne: 'inactive' } });
    res.json({ status: 'success', data: { warehouses }, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

router.get('/warehouses/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const warehouse = await Warehouse.findById(req.params.id);
    if (!warehouse) {
      res.status(404).json({ status: 'error', message: 'Warehouse not found' });
      return;
    }
    res.json({ status: 'success', data: { warehouse }, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// ==================== STATS ====================

router.get('/stats', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [totalItems, lowStockItems, outOfStockItems, totalWarehouses] = await Promise.all([
      InventoryItem.countDocuments({ status: 'active' }),
      InventoryItem.countDocuments({ stockStatus: 'low_stock', status: 'active' }),
      InventoryItem.countDocuments({ stockStatus: 'out_of_stock', status: 'active' }),
      Warehouse.countDocuments({ status: 'active' }),
    ]);

    const inventoryValue = await InventoryItem.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: null, total: { $sum: { $multiply: ['$quantity', '$costPrice'] } } } },
    ]);

    res.json({
      status: 'success',
      data: {
        totalItems,
        lowStockItems,
        outOfStockItems,
        totalWarehouses,
        inventoryValue: inventoryValue[0]?.total || 0,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Mount routes
app.use('/api/inventory', router);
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
      console.log(`🚀 Inventory Service started on port ${config.port}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
