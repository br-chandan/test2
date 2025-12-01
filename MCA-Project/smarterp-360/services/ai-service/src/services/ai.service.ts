import natural from 'natural';
import compromise from 'compromise';
import ss from 'simple-statistics';

// ============== NLP Query Processor ==============

interface ParsedQuery {
  intent: string;
  entities: {
    module?: string;
    action?: string;
    dateRange?: { start?: string; end?: string };
    quantity?: number;
    product?: string;
    vendor?: string;
    customer?: string;
    employee?: string;
    amount?: number;
    status?: string;
    department?: string;
  };
  confidence: number;
  suggestedResponse?: string;
}

const intents = {
  QUERY_STOCK: ['stock', 'inventory', 'quantity', 'available', 'in stock', 'how many'],
  CREATE_ORDER: ['create order', 'new order', 'place order', 'order', 'purchase'],
  CHECK_STATUS: ['status', 'where is', 'track', 'tracking', 'check'],
  GENERATE_REPORT: ['report', 'generate', 'export', 'download', 'summary'],
  CALCULATE: ['calculate', 'compute', 'total', 'sum', 'average'],
  FIND: ['find', 'search', 'look for', 'show', 'list', 'display'],
  APPROVE: ['approve', 'accept', 'confirm', 'authorize'],
  REJECT: ['reject', 'decline', 'deny', 'cancel'],
  UPDATE: ['update', 'modify', 'change', 'edit'],
  DELETE: ['delete', 'remove', 'erase'],
  HELP: ['help', 'assist', 'how to', 'what is', 'explain']
};

const modules = {
  PROCUREMENT: ['procurement', 'purchase', 'vendor', 'supplier', 'po', 'purchase order', 'grn'],
  INVENTORY: ['inventory', 'stock', 'warehouse', 'item', 'product', 'sku'],
  SALES: ['sales', 'order', 'customer', 'quotation', 'invoice', 'so'],
  FINANCE: ['finance', 'account', 'ledger', 'payment', 'journal', 'tax', 'invoice'],
  HR: ['hr', 'employee', 'salary', 'leave', 'attendance', 'payroll', 'department']
};

export class NLPQueryProcessor {
  private tokenizer: natural.WordTokenizer;
  private stemmer: typeof natural.PorterStemmer;

  constructor() {
    this.tokenizer = new natural.WordTokenizer();
    this.stemmer = natural.PorterStemmer;
  }

  parseQuery(query: string): ParsedQuery {
    const lowerQuery = query.toLowerCase();
    const tokens = this.tokenizer.tokenize(lowerQuery) || [];
    const doc = compromise(query);

    // Detect intent
    let detectedIntent = 'UNKNOWN';
    let intentConfidence = 0;

    for (const [intent, keywords] of Object.entries(intents)) {
      for (const keyword of keywords) {
        if (lowerQuery.includes(keyword)) {
          detectedIntent = intent;
          intentConfidence = Math.max(intentConfidence, keyword.split(' ').length / tokens.length);
          break;
        }
      }
    }

    // Detect module
    let detectedModule: string | undefined;
    for (const [module, keywords] of Object.entries(modules)) {
      for (const keyword of keywords) {
        if (lowerQuery.includes(keyword)) {
          detectedModule = module;
          break;
        }
      }
    }

    // Extract entities
    const entities: ParsedQuery['entities'] = {
      module: detectedModule
    };

    // Extract numbers
    const numbers = doc.numbers().json();
    if (numbers.length > 0) {
      entities.quantity = parseFloat(numbers[0].text);
    }

    // Extract money/amounts
    const moneyMatch = lowerQuery.match(/(?:rs\.?|₹|inr)\s*([\d,]+(?:\.\d{2})?)/i);
    if (moneyMatch) {
      entities.amount = parseFloat(moneyMatch[1].replace(/,/g, ''));
    }

    // Extract dates
    const dates = doc.dates().json();
    if (dates.length > 0) {
      entities.dateRange = { start: dates[0].text };
      if (dates.length > 1) {
        entities.dateRange.end = dates[1].text;
      }
    }

    // Extract status
    const statusKeywords = ['pending', 'approved', 'rejected', 'completed', 'draft', 'active', 'inactive'];
    for (const status of statusKeywords) {
      if (lowerQuery.includes(status)) {
        entities.status = status.toUpperCase();
        break;
      }
    }

    // Determine action based on intent
    switch (detectedIntent) {
      case 'QUERY_STOCK':
        entities.action = 'GET_STOCK';
        break;
      case 'CREATE_ORDER':
        entities.action = 'CREATE';
        break;
      case 'CHECK_STATUS':
        entities.action = 'GET_STATUS';
        break;
      case 'GENERATE_REPORT':
        entities.action = 'GENERATE_REPORT';
        break;
      case 'FIND':
        entities.action = 'SEARCH';
        break;
      case 'APPROVE':
        entities.action = 'APPROVE';
        break;
      case 'REJECT':
        entities.action = 'REJECT';
        break;
    }

    // Calculate overall confidence
    const confidence = Math.min(0.95, intentConfidence + (detectedModule ? 0.2 : 0) + (Object.keys(entities).length * 0.05));

    return {
      intent: detectedIntent,
      entities,
      confidence,
      suggestedResponse: this.generateSuggestedResponse(detectedIntent, entities)
    };
  }

  private generateSuggestedResponse(intent: string, entities: ParsedQuery['entities']): string {
    switch (intent) {
      case 'QUERY_STOCK':
        return entities.product 
          ? `I'll check the stock level for ${entities.product}` 
          : 'I can check inventory levels. Which product are you interested in?';
      case 'CREATE_ORDER':
        return entities.module === 'PROCUREMENT'
          ? 'I can help you create a purchase order. Please provide vendor and item details.'
          : 'I can help you create a sales order. Please provide customer and product details.';
      case 'CHECK_STATUS':
        return 'I can track the status. Please provide the order or document number.';
      case 'GENERATE_REPORT':
        return `I can generate ${entities.module || 'various'} reports. What specific report do you need?`;
      case 'HELP':
        return 'I can help you with: inventory queries, order creation, status tracking, report generation, and more.';
      default:
        return 'I understand you need assistance. Could you please provide more details?';
    }
  }

  extractProductName(query: string): string | null {
    const doc = compromise(query);
    const nouns = doc.nouns().json();
    
    // Filter out common words and return the most likely product name
    const excludeWords = ['stock', 'inventory', 'quantity', 'order', 'report', 'status'];
    const products = nouns.filter((n: any) => !excludeWords.includes(n.text.toLowerCase()));
    
    return products.length > 0 ? products[0].text : null;
  }
}

// ============== Auto-Fill Service ==============

interface AutoFillSuggestion {
  field: string;
  value: any;
  confidence: number;
  source: string;
}

export class AutoFillService {
  private historicalData: Map<string, any[]> = new Map();

  async loadHistoricalData(module: string, data: any[]): Promise<void> {
    this.historicalData.set(module, data);
  }

  getSuggestions(module: string, context: any): AutoFillSuggestion[] {
    const suggestions: AutoFillSuggestion[] = [];
    const data = this.historicalData.get(module) || [];

    switch (module) {
      case 'PURCHASE_ORDER':
        suggestions.push(...this.getPurchaseOrderSuggestions(context, data));
        break;
      case 'SALES_ORDER':
        suggestions.push(...this.getSalesOrderSuggestions(context, data));
        break;
      case 'INVOICE':
        suggestions.push(...this.getInvoiceSuggestions(context, data));
        break;
    }

    return suggestions.sort((a, b) => b.confidence - a.confidence);
  }

  private getPurchaseOrderSuggestions(context: any, historicalData: any[]): AutoFillSuggestion[] {
    const suggestions: AutoFillSuggestion[] = [];

    if (context.vendorId) {
      // Find most common items ordered from this vendor
      const vendorOrders = historicalData.filter(o => o.vendorId === context.vendorId);
      const itemFrequency: { [key: string]: number } = {};
      
      vendorOrders.forEach(order => {
        order.items?.forEach((item: any) => {
          itemFrequency[item.itemId] = (itemFrequency[item.itemId] || 0) + 1;
        });
      });

      const sortedItems = Object.entries(itemFrequency)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5);

      if (sortedItems.length > 0) {
        suggestions.push({
          field: 'suggestedItems',
          value: sortedItems.map(([itemId]) => itemId),
          confidence: 0.7,
          source: 'Purchase history'
        });
      }

      // Suggest payment terms
      const paymentTerms = vendorOrders.map(o => o.paymentTerms).filter(Boolean);
      if (paymentTerms.length > 0) {
        const mostCommonTerms = this.getMostFrequent(paymentTerms);
        suggestions.push({
          field: 'paymentTerms',
          value: mostCommonTerms,
          confidence: 0.8,
          source: 'Vendor history'
        });
      }
    }

    if (context.itemId) {
      // Suggest quantity based on average order quantity
      const itemOrders = historicalData.filter(o => 
        o.items?.some((i: any) => i.itemId === context.itemId)
      );
      
      const quantities = itemOrders.flatMap(o => 
        o.items.filter((i: any) => i.itemId === context.itemId).map((i: any) => i.quantity)
      );
      
      if (quantities.length > 0) {
        suggestions.push({
          field: 'quantity',
          value: Math.round(ss.mean(quantities)),
          confidence: 0.6,
          source: 'Average order quantity'
        });
      }
    }

    return suggestions;
  }

  private getSalesOrderSuggestions(context: any, historicalData: any[]): AutoFillSuggestion[] {
    const suggestions: AutoFillSuggestion[] = [];

    if (context.customerId) {
      const customerOrders = historicalData.filter(o => o.customerId === context.customerId);
      
      // Suggest shipping address
      const addresses = customerOrders.map(o => o.shippingAddress).filter(Boolean);
      if (addresses.length > 0) {
        suggestions.push({
          field: 'shippingAddress',
          value: addresses[addresses.length - 1],
          confidence: 0.85,
          source: 'Last order'
        });
      }

      // Suggest frequently bought items
      const itemFrequency: { [key: string]: number } = {};
      customerOrders.forEach(order => {
        order.items?.forEach((item: any) => {
          itemFrequency[item.itemId] = (itemFrequency[item.itemId] || 0) + 1;
        });
      });

      const topItems = Object.entries(itemFrequency)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5);

      if (topItems.length > 0) {
        suggestions.push({
          field: 'frequentItems',
          value: topItems.map(([itemId]) => itemId),
          confidence: 0.7,
          source: 'Purchase history'
        });
      }
    }

    return suggestions;
  }

  private getInvoiceSuggestions(context: any, historicalData: any[]): AutoFillSuggestion[] {
    const suggestions: AutoFillSuggestion[] = [];

    if (context.customerId) {
      const customerInvoices = historicalData.filter(i => i.customerId === context.customerId);
      
      // Suggest payment terms
      const terms = customerInvoices.map(i => i.paymentTerms).filter(Boolean);
      if (terms.length > 0) {
        suggestions.push({
          field: 'paymentTerms',
          value: this.getMostFrequent(terms),
          confidence: 0.8,
          source: 'Customer history'
        });
      }

      // Suggest tax configuration
      const taxCodes = customerInvoices.map(i => i.taxCode).filter(Boolean);
      if (taxCodes.length > 0) {
        suggestions.push({
          field: 'taxCode',
          value: this.getMostFrequent(taxCodes),
          confidence: 0.9,
          source: 'Previous invoices'
        });
      }
    }

    return suggestions;
  }

  private getMostFrequent<T>(arr: T[]): T {
    const frequency: { [key: string]: number } = {};
    arr.forEach(item => {
      const key = JSON.stringify(item);
      frequency[key] = (frequency[key] || 0) + 1;
    });
    
    const maxKey = Object.entries(frequency).sort(([, a], [, b]) => b - a)[0][0];
    return JSON.parse(maxKey);
  }
}

// ============== Anomaly Detection Service ==============

interface AnomalyResult {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  affectedEntity: any;
  suggestedAction?: string;
  confidence: number;
}

export class AnomalyDetectionService {
  detectPriceAnomaly(currentPrice: number, historicalPrices: number[], threshold: number = 2): AnomalyResult | null {
    if (historicalPrices.length < 5) return null;

    const mean = ss.mean(historicalPrices);
    const stdDev = ss.standardDeviation(historicalPrices);
    const zScore = (currentPrice - mean) / stdDev;

    if (Math.abs(zScore) > threshold) {
      const percentChange = ((currentPrice - mean) / mean) * 100;
      return {
        type: 'PRICE_ANOMALY',
        severity: Math.abs(zScore) > 3 ? 'critical' : Math.abs(zScore) > 2.5 ? 'high' : 'medium',
        description: `Price ${percentChange > 0 ? 'increase' : 'decrease'} of ${Math.abs(percentChange).toFixed(1)}% detected`,
        affectedEntity: { currentPrice, averagePrice: mean },
        suggestedAction: percentChange > 0 
          ? 'Review vendor pricing and negotiate' 
          : 'Verify if price reduction is legitimate',
        confidence: Math.min(0.95, 0.5 + (Math.abs(zScore) - threshold) * 0.15)
      };
    }

    return null;
  }

  detectQuantityAnomaly(currentQty: number, historicalQtys: number[], threshold: number = 2): AnomalyResult | null {
    if (historicalQtys.length < 5) return null;

    const mean = ss.mean(historicalQtys);
    const stdDev = ss.standardDeviation(historicalQtys);
    
    if (stdDev === 0) return null;
    
    const zScore = (currentQty - mean) / stdDev;

    if (Math.abs(zScore) > threshold) {
      return {
        type: 'QUANTITY_ANOMALY',
        severity: Math.abs(zScore) > 3 ? 'high' : 'medium',
        description: `Unusual order quantity: ${currentQty} (Average: ${mean.toFixed(0)})`,
        affectedEntity: { currentQty, averageQty: mean },
        suggestedAction: 'Verify order quantity with requestor',
        confidence: Math.min(0.9, 0.5 + (Math.abs(zScore) - threshold) * 0.15)
      };
    }

    return null;
  }

  detectDuplicateDocument(document: any, existingDocuments: any[]): AnomalyResult | null {
    for (const existing of existingDocuments) {
      const similarity = this.calculateDocumentSimilarity(document, existing);
      
      if (similarity > 0.9) {
        return {
          type: 'DUPLICATE_DOCUMENT',
          severity: 'high',
          description: `Potential duplicate detected (${(similarity * 100).toFixed(0)}% similar)`,
          affectedEntity: { newDocument: document, existingDocument: existing },
          suggestedAction: 'Review existing document before creating new one',
          confidence: similarity
        };
      }
    }

    return null;
  }

  private calculateDocumentSimilarity(doc1: any, doc2: any): number {
    let matchingFields = 0;
    let totalFields = 0;

    const fieldsToCompare = ['vendorId', 'customerId', 'totalAmount', 'items'];
    
    for (const field of fieldsToCompare) {
      if (doc1[field] !== undefined && doc2[field] !== undefined) {
        totalFields++;
        if (JSON.stringify(doc1[field]) === JSON.stringify(doc2[field])) {
          matchingFields++;
        }
      }
    }

    return totalFields > 0 ? matchingFields / totalFields : 0;
  }

  detectInventoryAnomaly(
    currentLevel: number, 
    reorderLevel: number, 
    maxLevel: number,
    consumptionHistory: number[]
  ): AnomalyResult | null {
    if (currentLevel < reorderLevel) {
      const avgConsumption = ss.mean(consumptionHistory);
      const daysUntilStockout = currentLevel / avgConsumption;
      
      return {
        type: 'LOW_STOCK',
        severity: daysUntilStockout < 3 ? 'critical' : daysUntilStockout < 7 ? 'high' : 'medium',
        description: `Stock below reorder level. Estimated ${daysUntilStockout.toFixed(0)} days until stockout`,
        affectedEntity: { currentLevel, reorderLevel, daysUntilStockout },
        suggestedAction: 'Create purchase order immediately',
        confidence: 0.95
      };
    }

    if (currentLevel > maxLevel * 1.2) {
      return {
        type: 'OVERSTOCK',
        severity: 'medium',
        description: `Stock exceeds maximum level by ${((currentLevel / maxLevel - 1) * 100).toFixed(0)}%`,
        affectedEntity: { currentLevel, maxLevel },
        suggestedAction: 'Consider reducing future orders or running promotions',
        confidence: 0.85
      };
    }

    return null;
  }

  detectPaymentDelayPattern(
    customerId: string,
    paymentHistory: Array<{ dueDate: Date; paidDate: Date }>
  ): AnomalyResult | null {
    const delays = paymentHistory.map(p => {
      const due = new Date(p.dueDate).getTime();
      const paid = new Date(p.paidDate).getTime();
      return (paid - due) / (1000 * 60 * 60 * 24); // Days
    });

    const latePayments = delays.filter(d => d > 0);
    const latePaymentRate = latePayments.length / delays.length;

    if (latePaymentRate > 0.5 && delays.length >= 5) {
      const avgDelay = ss.mean(latePayments);
      return {
        type: 'PAYMENT_DELAY_PATTERN',
        severity: latePaymentRate > 0.8 ? 'high' : 'medium',
        description: `Customer has ${(latePaymentRate * 100).toFixed(0)}% late payment rate with avg delay of ${avgDelay.toFixed(0)} days`,
        affectedEntity: { customerId, latePaymentRate, avgDelay },
        suggestedAction: 'Consider requiring advance payment or reducing credit limit',
        confidence: Math.min(0.9, 0.5 + (latePaymentRate - 0.5))
      };
    }

    return null;
  }
}

// ============== Demand Prediction Service ==============

interface PredictionResult {
  predictedValue: number;
  lowerBound: number;
  upperBound: number;
  confidence: number;
  factors: string[];
}

export class DemandPredictionService {
  predictDemand(historicalData: number[], periods: number = 3): PredictionResult {
    if (historicalData.length < 6) {
      return {
        predictedValue: ss.mean(historicalData),
        lowerBound: ss.min(historicalData),
        upperBound: ss.max(historicalData),
        confidence: 0.3,
        factors: ['Insufficient historical data - using simple average']
      };
    }

    // Calculate trend using linear regression
    const xValues = historicalData.map((_, i) => i);
    const regression = ss.linearRegression(xValues.map((x, i) => [x, historicalData[i]]));
    const trendLine = ss.linearRegressionLine(regression);

    // Calculate seasonal factor (simplified - comparing to same period last year if available)
    let seasonalFactor = 1;
    const factors: string[] = [];

    if (historicalData.length >= 12) {
      const recentPeriod = historicalData.slice(-3);
      const samePeriodLastYear = historicalData.slice(-15, -12);
      if (samePeriodLastYear.length === 3) {
        seasonalFactor = ss.mean(recentPeriod) / ss.mean(samePeriodLastYear);
        factors.push(`Seasonal adjustment: ${(seasonalFactor * 100 - 100).toFixed(1)}%`);
      }
    }

    // Predict next periods
    const lastIndex = historicalData.length - 1;
    const predictedValue = trendLine(lastIndex + periods) * seasonalFactor;

    // Calculate confidence interval
    const residuals = historicalData.map((y, x) => y - trendLine(x));
    const stdError = ss.standardDeviation(residuals);

    // Trend direction
    if (regression.m > 0.1) {
      factors.push(`Upward trend: +${(regression.m * 100).toFixed(1)}% per period`);
    } else if (regression.m < -0.1) {
      factors.push(`Downward trend: ${(regression.m * 100).toFixed(1)}% per period`);
    } else {
      factors.push('Stable trend');
    }

    // Calculate R-squared for confidence
    const yMean = ss.mean(historicalData);
    const ssTotal = ss.sum(historicalData.map(y => Math.pow(y - yMean, 2)));
    const ssResidual = ss.sum(residuals.map(r => Math.pow(r, 2)));
    const rSquared = 1 - (ssResidual / ssTotal);

    return {
      predictedValue: Math.max(0, Math.round(predictedValue)),
      lowerBound: Math.max(0, Math.round(predictedValue - 2 * stdError)),
      upperBound: Math.round(predictedValue + 2 * stdError),
      confidence: Math.min(0.95, Math.max(0.3, rSquared)),
      factors
    };
  }

  calculateReorderPoint(
    avgDailyDemand: number,
    leadTimeDays: number,
    safetyStockDays: number = 7
  ): { reorderPoint: number; safetyStock: number; orderQuantity: number } {
    const safetyStock = avgDailyDemand * safetyStockDays;
    const reorderPoint = (avgDailyDemand * leadTimeDays) + safetyStock;
    
    // Economic Order Quantity (simplified)
    const annualDemand = avgDailyDemand * 365;
    const orderingCost = 100; // Assumed fixed cost per order
    const holdingCostRate = 0.2; // 20% of item cost per year
    const itemCost = 100; // Assumed average item cost
    
    const eoq = Math.sqrt((2 * annualDemand * orderingCost) / (itemCost * holdingCostRate));

    return {
      reorderPoint: Math.round(reorderPoint),
      safetyStock: Math.round(safetyStock),
      orderQuantity: Math.round(eoq)
    };
  }
}

// ============== Smart Validation Service ==============

interface ValidationResult {
  isValid: boolean;
  errors: Array<{ field: string; message: string; severity: 'error' | 'warning' }>;
  suggestions: Array<{ field: string; message: string }>;
}

export class SmartValidationService {
  validatePurchaseOrder(po: any, context: any): ValidationResult {
    const errors: ValidationResult['errors'] = [];
    const suggestions: ValidationResult['suggestions'] = [];

    // Basic validations
    if (!po.vendorId) {
      errors.push({ field: 'vendorId', message: 'Vendor is required', severity: 'error' });
    }

    if (!po.items || po.items.length === 0) {
      errors.push({ field: 'items', message: 'At least one item is required', severity: 'error' });
    }

    // Smart validations
    if (context.vendorHistory?.avgOrderValue) {
      const orderValue = po.items?.reduce((sum: number, item: any) => 
        sum + (item.quantity * item.unitPrice), 0) || 0;
      
      if (orderValue > context.vendorHistory.avgOrderValue * 3) {
        errors.push({
          field: 'totalAmount',
          message: `Order value is 3x higher than average (₹${context.vendorHistory.avgOrderValue.toFixed(0)})`,
          severity: 'warning'
        });
      }
    }

    // Check for inactive vendor
    if (context.vendor?.status === 'inactive') {
      errors.push({
        field: 'vendorId',
        message: 'Selected vendor is inactive',
        severity: 'error'
      });
    }

    // Check budget
    if (context.departmentBudget) {
      const orderValue = po.items?.reduce((sum: number, item: any) => 
        sum + (item.quantity * item.unitPrice), 0) || 0;
      
      if (orderValue > context.departmentBudget.remaining) {
        errors.push({
          field: 'totalAmount',
          message: `Order exceeds remaining budget (₹${context.departmentBudget.remaining.toFixed(0)} available)`,
          severity: 'warning'
        });
        suggestions.push({
          field: 'totalAmount',
          message: 'Consider splitting the order or requesting budget approval'
        });
      }
    }

    // Suggest better pricing
    if (context.alternativeVendors?.length > 0) {
      const cheaperVendor = context.alternativeVendors.find((v: any) => 
        v.avgPrice < context.vendor?.avgPrice * 0.9
      );
      if (cheaperVendor) {
        suggestions.push({
          field: 'vendorId',
          message: `${cheaperVendor.name} offers ~${((1 - cheaperVendor.avgPrice / context.vendor.avgPrice) * 100).toFixed(0)}% lower prices`
        });
      }
    }

    return {
      isValid: !errors.some(e => e.severity === 'error'),
      errors,
      suggestions
    };
  }

  validateSalesOrder(so: any, context: any): ValidationResult {
    const errors: ValidationResult['errors'] = [];
    const suggestions: ValidationResult['suggestions'] = [];

    // Basic validations
    if (!so.customerId) {
      errors.push({ field: 'customerId', message: 'Customer is required', severity: 'error' });
    }

    // Credit limit check
    if (context.customer?.creditLimit) {
      const orderValue = so.items?.reduce((sum: number, item: any) => 
        sum + (item.quantity * item.unitPrice), 0) || 0;
      const newOutstanding = (context.customer.outstandingAmount || 0) + orderValue;
      
      if (newOutstanding > context.customer.creditLimit) {
        errors.push({
          field: 'totalAmount',
          message: `Order will exceed customer credit limit (Limit: ₹${context.customer.creditLimit}, Outstanding: ₹${context.customer.outstandingAmount})`,
          severity: 'warning'
        });
        suggestions.push({
          field: 'paymentTerms',
          message: 'Consider requesting advance payment for this order'
        });
      }
    }

    // Stock availability check
    if (context.inventory) {
      for (const item of so.items || []) {
        const stock = context.inventory[item.itemId];
        if (stock && item.quantity > stock.available) {
          errors.push({
            field: `items.${item.itemId}`,
            message: `Insufficient stock for ${item.itemName}. Available: ${stock.available}`,
            severity: 'warning'
          });
          suggestions.push({
            field: `items.${item.itemId}`,
            message: `Expected restock in ${stock.leadTimeDays || 7} days`
          });
        }
      }
    }

    return {
      isValid: !errors.some(e => e.severity === 'error'),
      errors,
      suggestions
    };
  }
}

// Export all services
export {
  NLPQueryProcessor,
  AutoFillService,
  AnomalyDetectionService,
  DemandPredictionService,
  SmartValidationService
};
