import express, { Application, Request, Response, Router } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'path';

import { config } from './config';
import { logger, morganStream } from './utils/logger';
import { rateLimiter, authRateLimiter } from './middlewares/rateLimit.middleware';
import { authenticate, optionalAuth } from './middlewares/auth.middleware';
import {
  requestIdMiddleware,
  requestLogger,
  errorHandler,
  notFoundHandler,
  securityHeaders,
} from './middlewares/common.middleware';
import { setupProxyRoutes, requiresAuth, getRouteConfig } from './services/proxy.service';

class ApiGateway {
  private app: Application;
  private router: Router;

  constructor() {
    this.app = express();
    this.router = Router();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeProxyRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security middlewares
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
    }));
    this.app.use(securityHeaders);
    
    // CORS
    this.app.use(cors(config.cors));
    
    // Compression
    this.app.use(compression());
    
    // Request parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    
    // Request ID and logging
    this.app.use(requestIdMiddleware);
    this.app.use(morgan('combined', { stream: morganStream }));
    this.app.use(requestLogger);
    
    // Rate limiting
    this.app.use(rateLimiter);
  }

  private initializeRoutes(): void {
    // Health check endpoints
    this.app.get('/health', (req: Request, res: Response) => {
      res.status(200).json({
        status: 'healthy',
        service: 'api-gateway',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      });
    });

    this.app.get('/ready', (req: Request, res: Response) => {
      // TODO: Add actual readiness checks (DB, Redis, etc.)
      res.status(200).json({
        status: 'ready',
        service: 'api-gateway',
        timestamp: new Date().toISOString(),
      });
    });

    // API documentation
    try {
      const swaggerDocument = YAML.load(path.join(__dirname, '../docs/openapi.yaml'));
      this.app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'SmartERP 360 API Documentation',
      }));
    } catch (error) {
      logger.warn('OpenAPI spec not found, skipping Swagger UI setup');
    }

    // API info endpoint
    this.app.get('/api', (req: Request, res: Response) => {
      res.status(200).json({
        name: 'SmartERP 360 API',
        version: config.api.version,
        description: 'Enterprise Resource Planning with AI-driven automation',
        documentation: '/api/docs',
        endpoints: {
          auth: '/api/v1/auth',
          procurement: '/api/v1/procurement',
          inventory: '/api/v1/inventory',
          sales: '/api/v1/sales',
          finance: '/api/v1/finance',
          hr: '/api/v1/hr',
          ai: '/api/v1/ai',
        },
        timestamp: new Date().toISOString(),
      });
    });

    // Apply authentication conditionally
    this.app.use('/api/v1', (req, res, next) => {
      const route = getRouteConfig(req.path);
      
      // Apply stricter rate limiting for auth routes
      if (req.path.startsWith('/api/v1/auth')) {
        return authRateLimiter(req, res, next);
      }
      
      // Check if route requires authentication
      if (route && route.auth) {
        return authenticate(req, res, next);
      }
      
      // Optional auth for public routes
      return optionalAuth(req, res, next);
    });
  }

  private initializeProxyRoutes(): void {
    // Setup proxy routes to microservices
    setupProxyRoutes(this.router);
    this.app.use(this.router);
  }

  private initializeErrorHandling(): void {
    // 404 handler
    this.app.use(notFoundHandler);
    
    // Global error handler
    this.app.use(errorHandler);
  }

  public start(): void {
    const { port, host } = config.server;
    
    this.app.listen(port, () => {
      logger.info(`🚀 API Gateway started`, {
        port,
        host,
        env: config.server.env,
        apiVersion: config.api.version,
      });
      logger.info(`📚 API Documentation available at http://${host}:${port}/api/docs`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      logger.info('SIGTERM received. Shutting down gracefully...');
      process.exit(0);
    });

    process.on('SIGINT', () => {
      logger.info('SIGINT received. Shutting down gracefully...');
      process.exit(0);
    });
  }

  public getApp(): Application {
    return this.app;
  }
}

// Create and start gateway
const gateway = new ApiGateway();

// Export for testing
export const app = gateway.getApp();

// Start server
gateway.start();

export default gateway;
