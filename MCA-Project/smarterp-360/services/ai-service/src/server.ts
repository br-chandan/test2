import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import {
  NLPQueryProcessor,
  AutoFillService,
  AnomalyDetectionService,
  DemandPredictionService,
  SmartValidationService
} from './services/ai.service';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3007;

// Initialize services
const nlpProcessor = new NLPQueryProcessor();
const autoFillService = new AutoFillService();
const anomalyDetector = new AnomalyDetectionService();
const demandPredictor = new DemandPredictionService();
const smartValidator = new SmartValidationService();

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = uuidv4();
  (req as any).requestId = requestId;
  console.log(`[${new Date().toISOString()}] ${requestId} ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'healthy', service: 'ai-service' });
});

// ============== NLP Routes ==============

app.post('/api/nlp/parse', async (req: Request, res: Response) => {
  try {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ success: false, error: 'Query is required' });
    }

    const result = nlpProcessor.parseQuery(query);
    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error parsing query:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/nlp/extract-product', async (req: Request, res: Response) => {
  try {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ success: false, error: 'Query is required' });
    }

    const productName = nlpProcessor.extractProductName(query);
    res.json({ success: true, data: { productName } });
  } catch (error: any) {
    console.error('Error extracting product:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Auto-Fill Routes ==============

app.post('/api/autofill/load-history', async (req: Request, res: Response) => {
  try {
    const { module, data } = req.body;
    if (!module || !data) {
      return res.status(400).json({ success: false, error: 'Module and data are required' });
    }

    await autoFillService.loadHistoricalData(module, data);
    res.json({ success: true, message: 'Historical data loaded' });
  } catch (error: any) {
    console.error('Error loading history:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/autofill/suggestions', async (req: Request, res: Response) => {
  try {
    const { module, context } = req.body;
    if (!module) {
      return res.status(400).json({ success: false, error: 'Module is required' });
    }

    const suggestions = autoFillService.getSuggestions(module, context || {});
    res.json({ success: true, data: suggestions });
  } catch (error: any) {
    console.error('Error getting suggestions:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Anomaly Detection Routes ==============

app.post('/api/anomaly/price', async (req: Request, res: Response) => {
  try {
    const { currentPrice, historicalPrices, threshold } = req.body;
    if (currentPrice === undefined || !historicalPrices) {
      return res.status(400).json({ success: false, error: 'currentPrice and historicalPrices are required' });
    }

    const anomaly = anomalyDetector.detectPriceAnomaly(currentPrice, historicalPrices, threshold);
    res.json({ 
      success: true, 
      data: { 
        isAnomaly: !!anomaly, 
        anomaly 
      } 
    });
  } catch (error: any) {
    console.error('Error detecting price anomaly:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/anomaly/quantity', async (req: Request, res: Response) => {
  try {
    const { currentQty, historicalQtys, threshold } = req.body;
    if (currentQty === undefined || !historicalQtys) {
      return res.status(400).json({ success: false, error: 'currentQty and historicalQtys are required' });
    }

    const anomaly = anomalyDetector.detectQuantityAnomaly(currentQty, historicalQtys, threshold);
    res.json({ 
      success: true, 
      data: { 
        isAnomaly: !!anomaly, 
        anomaly 
      } 
    });
  } catch (error: any) {
    console.error('Error detecting quantity anomaly:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/anomaly/duplicate', async (req: Request, res: Response) => {
  try {
    const { document, existingDocuments } = req.body;
    if (!document || !existingDocuments) {
      return res.status(400).json({ success: false, error: 'document and existingDocuments are required' });
    }

    const anomaly = anomalyDetector.detectDuplicateDocument(document, existingDocuments);
    res.json({ 
      success: true, 
      data: { 
        isDuplicate: !!anomaly, 
        anomaly 
      } 
    });
  } catch (error: any) {
    console.error('Error detecting duplicate:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/anomaly/inventory', async (req: Request, res: Response) => {
  try {
    const { currentLevel, reorderLevel, maxLevel, consumptionHistory } = req.body;
    if (currentLevel === undefined || reorderLevel === undefined || maxLevel === undefined) {
      return res.status(400).json({ success: false, error: 'Stock levels are required' });
    }

    const anomaly = anomalyDetector.detectInventoryAnomaly(
      currentLevel, 
      reorderLevel, 
      maxLevel, 
      consumptionHistory || []
    );
    res.json({ 
      success: true, 
      data: { 
        isAnomaly: !!anomaly, 
        anomaly 
      } 
    });
  } catch (error: any) {
    console.error('Error detecting inventory anomaly:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/anomaly/payment-pattern', async (req: Request, res: Response) => {
  try {
    const { customerId, paymentHistory } = req.body;
    if (!customerId || !paymentHistory) {
      return res.status(400).json({ success: false, error: 'customerId and paymentHistory are required' });
    }

    const anomaly = anomalyDetector.detectPaymentDelayPattern(customerId, paymentHistory);
    res.json({ 
      success: true, 
      data: { 
        hasPattern: !!anomaly, 
        anomaly 
      } 
    });
  } catch (error: any) {
    console.error('Error detecting payment pattern:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Prediction Routes ==============

app.post('/api/predict/demand', async (req: Request, res: Response) => {
  try {
    const { historicalData, periods } = req.body;
    if (!historicalData || !Array.isArray(historicalData)) {
      return res.status(400).json({ success: false, error: 'historicalData array is required' });
    }

    const prediction = demandPredictor.predictDemand(historicalData, periods || 3);
    res.json({ success: true, data: prediction });
  } catch (error: any) {
    console.error('Error predicting demand:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/predict/reorder-point', async (req: Request, res: Response) => {
  try {
    const { avgDailyDemand, leadTimeDays, safetyStockDays } = req.body;
    if (avgDailyDemand === undefined || leadTimeDays === undefined) {
      return res.status(400).json({ success: false, error: 'avgDailyDemand and leadTimeDays are required' });
    }

    const result = demandPredictor.calculateReorderPoint(
      avgDailyDemand, 
      leadTimeDays, 
      safetyStockDays
    );
    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error calculating reorder point:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Validation Routes ==============

app.post('/api/validate/purchase-order', async (req: Request, res: Response) => {
  try {
    const { purchaseOrder, context } = req.body;
    if (!purchaseOrder) {
      return res.status(400).json({ success: false, error: 'purchaseOrder is required' });
    }

    const result = smartValidator.validatePurchaseOrder(purchaseOrder, context || {});
    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error validating purchase order:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/validate/sales-order', async (req: Request, res: Response) => {
  try {
    const { salesOrder, context } = req.body;
    if (!salesOrder) {
      return res.status(400).json({ success: false, error: 'salesOrder is required' });
    }

    const result = smartValidator.validateSalesOrder(salesOrder, context || {});
    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error validating sales order:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Chat Assistant Route ==============

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const chatHistory: Map<string, ChatMessage[]> = new Map();

app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { sessionId, message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    const session = sessionId || uuidv4();
    const history = chatHistory.get(session) || [];

    // Add user message
    history.push({
      role: 'user',
      content: message,
      timestamp: new Date()
    });

    // Parse the query
    const parsed = nlpProcessor.parseQuery(message);

    // Generate response based on intent
    let response: string;

    switch (parsed.intent) {
      case 'QUERY_STOCK':
        response = `To check stock levels, I need the product name or SKU. ${
          parsed.entities.quantity 
            ? `I see you mentioned a quantity of ${parsed.entities.quantity}.` 
            : ''
        } You can say something like "What is the stock level for Product XYZ?"`;
        break;

      case 'CREATE_ORDER':
        const orderType = parsed.entities.module === 'PROCUREMENT' ? 'purchase' : 'sales';
        response = `I can help you create a ${orderType} order. Please provide:\n` +
          `- ${orderType === 'purchase' ? 'Vendor' : 'Customer'} name\n` +
          `- Items and quantities\n` +
          `- Delivery date (optional)`;
        break;

      case 'CHECK_STATUS':
        response = 'To track an order or document, please provide the reference number (e.g., PO-2024-001234).';
        break;

      case 'GENERATE_REPORT':
        const reportTypes = parsed.entities.module === 'INVENTORY' 
          ? 'Stock Report, Movement Report, Valuation Report'
          : parsed.entities.module === 'SALES'
          ? 'Sales Summary, Customer Analysis, Invoice Aging'
          : 'Trial Balance, P&L Statement, Balance Sheet';
        response = `I can generate various ${parsed.entities.module?.toLowerCase() || ''} reports including: ${reportTypes}. Which one would you like?`;
        break;

      case 'HELP':
        response = `I'm your SmartERP AI Assistant. I can help you with:\n\n` +
          `📦 **Inventory**: Check stock levels, reorder suggestions\n` +
          `🛒 **Procurement**: Create purchase orders, track deliveries\n` +
          `💰 **Sales**: Create orders, generate invoices\n` +
          `📊 **Reports**: Generate various business reports\n` +
          `🔍 **Search**: Find documents, customers, vendors\n\n` +
          `Just ask naturally, like "What's the stock of Product A?" or "Create a new purchase order"`;
        break;

      default:
        response = `I understood you're asking about ${parsed.entities.module || 'something'} ` +
          `with ${parsed.confidence < 0.5 ? 'low' : 'moderate'} confidence. ` +
          `Could you please provide more details or rephrase your question?`;
    }

    // Add assistant response
    history.push({
      role: 'assistant',
      content: response,
      timestamp: new Date()
    });

    chatHistory.set(session, history.slice(-50)); // Keep last 50 messages

    res.json({
      success: true,
      data: {
        sessionId: session,
        response,
        parsed,
        suggestions: [
          'Check inventory levels',
          'Create purchase order',
          'View pending approvals',
          'Generate sales report'
        ]
      }
    });
  } catch (error: any) {
    console.error('Error in chat:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/chat/history/:sessionId', async (req: Request, res: Response) => {
  try {
    const history = chatHistory.get(req.params.sessionId) || [];
    res.json({ success: true, data: history });
  } catch (error: any) {
    console.error('Error fetching chat history:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============== Dashboard Insights Route ==============

app.post('/api/insights/dashboard', async (req: Request, res: Response) => {
  try {
    const { 
      salesData, 
      inventoryData, 
      paymentData,
      period 
    } = req.body;

    const insights: any[] = [];

    // Sales insights
    if (salesData?.monthly && salesData.monthly.length >= 3) {
      const prediction = demandPredictor.predictDemand(salesData.monthly);
      insights.push({
        category: 'Sales',
        type: 'prediction',
        title: 'Sales Forecast',
        description: `Next month's predicted sales: ₹${prediction.predictedValue.toLocaleString()}`,
        confidence: prediction.confidence,
        factors: prediction.factors
      });
    }

    // Inventory insights
    if (inventoryData?.lowStock && inventoryData.lowStock.length > 0) {
      insights.push({
        category: 'Inventory',
        type: 'alert',
        title: 'Low Stock Alert',
        description: `${inventoryData.lowStock.length} items are below reorder level`,
        severity: 'high',
        items: inventoryData.lowStock.slice(0, 5)
      });
    }

    // Payment insights
    if (paymentData?.overdue && paymentData.overdue.length > 0) {
      const totalOverdue = paymentData.overdue.reduce((sum: number, p: any) => sum + p.amount, 0);
      insights.push({
        category: 'Finance',
        type: 'alert',
        title: 'Overdue Payments',
        description: `₹${totalOverdue.toLocaleString()} in overdue receivables from ${paymentData.overdue.length} invoices`,
        severity: 'medium'
      });
    }

    res.json({ 
      success: true, 
      data: {
        insights,
        generatedAt: new Date(),
        period: period || 'current'
      }
    });
  } catch (error: any) {
    console.error('Error generating insights:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// Start server
const startServer = async () => {
  try {
    // Connect to MongoDB (for storing models/training data if needed)
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/smarterp_ai';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`AI service running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
