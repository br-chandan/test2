import { EventEmitter } from 'events';
import { Kafka, Producer } from 'kafkajs';

// Event types
export interface ProcurementEvent {
  type: string;
  payload: any;
  metadata: {
    timestamp: Date;
    source: string;
    correlationId?: string;
  };
}

// Kafka configuration
const kafka = new Kafka({
  clientId: 'procurement-service',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

let producer: Producer | null = null;

// Initialize Kafka producer
const initKafkaProducer = async (): Promise<void> => {
  try {
    producer = kafka.producer();
    await producer.connect();
    console.log('✅ Kafka producer connected');
  } catch (error) {
    console.error('Failed to connect Kafka producer:', error);
  }
};

// Event Emitter for internal events
class ProcurementEventEmitter extends EventEmitter {
  constructor() {
    super();
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    // Vendor events
    this.on('vendor.created', async (data) => {
      await this.publishToKafka('smarterp.procurement', {
        type: 'VENDOR_CREATED',
        payload: data,
        metadata: {
          timestamp: new Date(),
          source: 'procurement-service',
        },
      });
    });

    this.on('vendor.updated', async (data) => {
      await this.publishToKafka('smarterp.procurement', {
        type: 'VENDOR_UPDATED',
        payload: data,
        metadata: {
          timestamp: new Date(),
          source: 'procurement-service',
        },
      });
    });

    // Purchase Order events
    this.on('purchaseOrder.created', async (data) => {
      await this.publishToKafka('smarterp.procurement', {
        type: 'PURCHASE_ORDER_CREATED',
        payload: data,
        metadata: {
          timestamp: new Date(),
          source: 'procurement-service',
        },
      });
    });

    this.on('purchaseOrder.approved', async (data) => {
      await this.publishToKafka('smarterp.procurement', {
        type: 'PURCHASE_ORDER_APPROVED',
        payload: data,
        metadata: {
          timestamp: new Date(),
          source: 'procurement-service',
        },
      });
    });

    this.on('purchaseOrder.rejected', async (data) => {
      await this.publishToKafka('smarterp.procurement', {
        type: 'PURCHASE_ORDER_REJECTED',
        payload: data,
        metadata: {
          timestamp: new Date(),
          source: 'procurement-service',
        },
      });
    });

    // GRN events
    this.on('grn.created', async (data) => {
      await this.publishToKafka('smarterp.procurement', {
        type: 'GRN_CREATED',
        payload: data,
        metadata: {
          timestamp: new Date(),
          source: 'procurement-service',
        },
      });
    });

    this.on('grn.accepted', async (data) => {
      // Publish to inventory service
      await this.publishToKafka('smarterp.inventory', {
        type: 'STOCK_INWARD',
        payload: {
          grnId: data.grn._id,
          items: data.grn.items.map((item: any) => ({
            productId: item.productId,
            quantity: item.acceptedQuantity,
            batchNumber: item.batchNumber,
            expiryDate: item.expiryDate,
          })),
          warehouseId: data.grn.warehouseId,
        },
        metadata: {
          timestamp: new Date(),
          source: 'procurement-service',
        },
      });

      // Publish to finance service
      await this.publishToKafka('smarterp.finance', {
        type: 'PURCHASE_ENTRY',
        payload: {
          grnId: data.grn._id,
          vendorId: data.grn.vendorId,
          purchaseOrderId: data.grn.purchaseOrderId,
          items: data.grn.items,
        },
        metadata: {
          timestamp: new Date(),
          source: 'procurement-service',
        },
      });
    });

    this.on('grn.inspected', async (data) => {
      await this.publishToKafka('smarterp.procurement', {
        type: 'GRN_INSPECTED',
        payload: data,
        metadata: {
          timestamp: new Date(),
          source: 'procurement-service',
        },
      });
    });
  }

  private async publishToKafka(topic: string, event: ProcurementEvent): Promise<void> {
    if (!producer) {
      console.warn('Kafka producer not initialized, skipping event publish');
      return;
    }

    try {
      await producer.send({
        topic,
        messages: [
          {
            key: event.type,
            value: JSON.stringify(event),
            timestamp: Date.now().toString(),
          },
        ],
      });
      console.log(`Event published to ${topic}:`, event.type);
    } catch (error) {
      console.error('Failed to publish event to Kafka:', error);
    }
  }
}

export const eventEmitter = new ProcurementEventEmitter();

// Initialize Kafka on module load
initKafkaProducer().catch(console.error);

export default eventEmitter;
