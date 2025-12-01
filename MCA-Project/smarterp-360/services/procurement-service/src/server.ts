import express, { Application, Request, Response, NextFunction, Router } from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { body, query, param } from 'express-validator';
import dotenv from 'dotenv';

import { procurementService } from './services/procurement.service';

dotenv.config();

// Create Express app
const app: Application = express();
const router = Router();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuration
const config = {
  port: parseInt(process.env.PROCUREMENT_SERVICE_PORT || '3002', 10),
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/smarterp360_procurement',
};

// Auth middleware - extracts user from gateway headers
const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const userId = req.headers['x-user-id'] as string;
  const userEmail = req.headers['x-user-email'] as string;
  const userRole = req.headers['x-user-role'] as string;
  const userPermissions = req.headers['x-user-permissions'] as string;

  if (!userId) {
    res.status(401).json({
      status: 'error',
      message: 'Authentication required',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  (req as any).user = {
    userId,
    email: userEmail,
    role: userRole,
    permissions: userPermissions ? JSON.parse(userPermissions) : [],
  };

  next();
};

// Validation error handler
const handleValidation = (req: Request, res: Response, next: NextFunction): void => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors: errors.array(),
      timestamp: new Date().toISOString(),
    });
    return;
  }
  next();
};

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'procurement-service',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ==================== VENDOR ROUTES ====================

router.post('/vendors',
  authenticate,
  [
    body('name').trim().notEmpty().withMessage('Vendor name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').notEmpty().withMessage('Phone is required'),
    body('category').isIn(['raw_materials', 'equipment', 'services', 'consumables', 'packaging', 'other']),
    body('address.street').notEmpty(),
    body('address.city').notEmpty(),
    body('address.state').notEmpty(),
    body('address.postalCode').notEmpty(),
  ],
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const vendor = await procurementService.createVendor(req.body, (req as any).user.userId);
      res.status(201).json({
        status: 'success',
        message: 'Vendor created successfully',
        data: { vendor },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      next(error);
    }
  }
);

router.get('/vendors',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await procurementService.getVendors({
        status: req.query.status as string,
        category: req.query.category as string,
        search: req.query.search as string,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        sortBy: req.query.sortBy as string,
        sortOrder: req.query.sortOrder as 'asc' | 'desc',
      });
      res.status(200).json({
        status: 'success',
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/vendors/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const vendor = await procurementService.getVendorById(req.params.id);
      if (!vendor) {
        res.status(404).json({
          status: 'error',
          message: 'Vendor not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        data: { vendor },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.put('/vendors/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const vendor = await procurementService.updateVendor(req.params.id, req.body, (req as any).user.userId);
      if (!vendor) {
        res.status(404).json({
          status: 'error',
          message: 'Vendor not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        message: 'Vendor updated successfully',
        data: { vendor },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.delete('/vendors/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await procurementService.deleteVendor(req.params.id);
      if (!result) {
        res.status(404).json({
          status: 'error',
          message: 'Vendor not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        message: 'Vendor deleted successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// ==================== PURCHASE ORDER ROUTES ====================

router.post('/purchase-orders',
  authenticate,
  [
    body('vendorId').notEmpty().withMessage('Vendor is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
    body('expectedDeliveryDate').isISO8601().withMessage('Valid delivery date is required'),
    body('shippingAddress').notEmpty(),
    body('billingAddress').notEmpty(),
  ],
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const po = await procurementService.createPurchaseOrder(req.body, (req as any).user.userId);
      res.status(201).json({
        status: 'success',
        message: 'Purchase Order created successfully',
        data: { purchaseOrder: po },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message === 'Vendor not found') {
        res.status(404).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }
);

router.get('/purchase-orders',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await procurementService.getPurchaseOrders({
        status: req.query.status as string,
        vendorId: req.query.vendorId as string,
        fromDate: req.query.fromDate ? new Date(req.query.fromDate as string) : undefined,
        toDate: req.query.toDate ? new Date(req.query.toDate as string) : undefined,
        minAmount: req.query.minAmount ? parseFloat(req.query.minAmount as string) : undefined,
        maxAmount: req.query.maxAmount ? parseFloat(req.query.maxAmount as string) : undefined,
        search: req.query.search as string,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        sortBy: req.query.sortBy as string,
        sortOrder: req.query.sortOrder as 'asc' | 'desc',
      });
      res.status(200).json({
        status: 'success',
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/purchase-orders/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const po = await procurementService.getPurchaseOrderById(req.params.id);
      if (!po) {
        res.status(404).json({
          status: 'error',
          message: 'Purchase Order not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        data: { purchaseOrder: po },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.put('/purchase-orders/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const po = await procurementService.updatePurchaseOrder(req.params.id, req.body, (req as any).user.userId);
      if (!po) {
        res.status(404).json({
          status: 'error',
          message: 'Purchase Order not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        message: 'Purchase Order updated successfully',
        data: { purchaseOrder: po },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message.includes('Cannot update')) {
        res.status(400).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }
);

router.post('/purchase-orders/:id/submit',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const po = await procurementService.submitForApproval(req.params.id, (req as any).user.userId);
      if (!po) {
        res.status(404).json({
          status: 'error',
          message: 'Purchase Order not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        message: 'Purchase Order submitted for approval',
        data: { purchaseOrder: po },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(400).json({
        status: 'error',
        message: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }
);

router.post('/purchase-orders/:id/approve',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const po = await procurementService.approvePurchaseOrder(
        req.params.id,
        (req as any).user.userId,
        req.body.comments
      );
      if (!po) {
        res.status(404).json({
          status: 'error',
          message: 'Purchase Order not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        message: 'Purchase Order approved successfully',
        data: { purchaseOrder: po },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(400).json({
        status: 'error',
        message: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }
);

router.post('/purchase-orders/:id/reject',
  authenticate,
  [body('reason').notEmpty().withMessage('Rejection reason is required')],
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const po = await procurementService.rejectPurchaseOrder(
        req.params.id,
        (req as any).user.userId,
        req.body.reason
      );
      if (!po) {
        res.status(404).json({
          status: 'error',
          message: 'Purchase Order not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        message: 'Purchase Order rejected',
        data: { purchaseOrder: po },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(400).json({
        status: 'error',
        message: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }
);

// ==================== GRN ROUTES ====================

router.post('/grn',
  authenticate,
  [
    body('purchaseOrderId').notEmpty().withMessage('Purchase Order is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
    body('warehouseId').notEmpty().withMessage('Warehouse is required'),
  ],
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const grn = await procurementService.createGoodsReceiptNote(req.body, (req as any).user.userId);
      res.status(201).json({
        status: 'success',
        message: 'Goods Receipt Note created successfully',
        data: { grn },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message.includes('not found') || error.message.includes('Cannot create')) {
        res.status(400).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }
);

router.get('/grn',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await procurementService.getGoodsReceiptNotes({
        status: req.query.status as string,
        vendorId: req.query.vendorId as string,
        purchaseOrderId: req.query.purchaseOrderId as string,
        warehouseId: req.query.warehouseId as string,
        fromDate: req.query.fromDate ? new Date(req.query.fromDate as string) : undefined,
        toDate: req.query.toDate ? new Date(req.query.toDate as string) : undefined,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        sortBy: req.query.sortBy as string,
        sortOrder: req.query.sortOrder as 'asc' | 'desc',
      });
      res.status(200).json({
        status: 'success',
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/grn/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const grn = await procurementService.getGRNById(req.params.id);
      if (!grn) {
        res.status(404).json({
          status: 'error',
          message: 'GRN not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        data: { grn },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post('/grn/:id/inspect',
  authenticate,
  [body('items').isArray({ min: 1 })],
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const grn = await procurementService.inspectGRN(req.params.id, req.body.items, (req as any).user.userId);
      if (!grn) {
        res.status(404).json({
          status: 'error',
          message: 'GRN not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        message: 'GRN inspected successfully',
        data: { grn },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(400).json({
        status: 'error',
        message: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }
);

router.post('/grn/:id/accept',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const grn = await procurementService.acceptGRN(req.params.id, (req as any).user.userId);
      if (!grn) {
        res.status(404).json({
          status: 'error',
          message: 'GRN not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'success',
        message: 'GRN accepted successfully',
        data: { grn },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(400).json({
        status: 'error',
        message: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }
);

// ==================== STATS ROUTE ====================

router.get('/stats',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = await procurementService.getProcurementStats();
      res.status(200).json({
        status: 'success',
        data: stats,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Mount router
app.use('/api/procurement', router);
app.use('/api', router); // Also mount without prefix for gateway routing

// Error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found',
    timestamp: new Date().toISOString(),
  });
});

// Start server
const startServer = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('✅ Connected to MongoDB');

    app.listen(config.port, () => {
      console.log(`🚀 Procurement Service started on port ${config.port}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Closing connections...');
  await mongoose.connection.close();
  process.exit(0);
});

startServer();

export default app;
