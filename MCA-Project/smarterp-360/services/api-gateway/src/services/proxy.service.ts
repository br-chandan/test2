import { Request, Response, NextFunction, Router, RequestHandler } from 'express';
import { createProxyMiddleware, Options, fixRequestBody } from 'http-proxy-middleware';
import { IncomingMessage, ServerResponse } from 'http';
import { ClientRequest } from 'http';
import { config } from '../config';
import { logger } from '../utils/logger';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

// Route configuration type
interface RouteConfig {
  path: string;
  target: string;
  auth: boolean;
  rateLimit?: 'standard' | 'strict' | 'relaxed';
}

// Service routes configuration
const routes: RouteConfig[] = [
  // Auth Service Routes (no auth required for login/register)
  { path: '/api/v1/auth', target: config.services.auth, auth: false, rateLimit: 'strict' },
  
  // Procurement Service Routes
  { path: '/api/v1/procurement', target: config.services.procurement, auth: true },
  { path: '/api/v1/vendors', target: config.services.procurement, auth: true },
  { path: '/api/v1/purchase-orders', target: config.services.procurement, auth: true },
  { path: '/api/v1/grn', target: config.services.procurement, auth: true },
  
  // Inventory Service Routes
  { path: '/api/v1/inventory', target: config.services.inventory, auth: true },
  { path: '/api/v1/stock', target: config.services.inventory, auth: true },
  { path: '/api/v1/warehouses', target: config.services.inventory, auth: true },
  
  // Sales Service Routes
  { path: '/api/v1/sales', target: config.services.sales, auth: true },
  { path: '/api/v1/customers', target: config.services.sales, auth: true },
  { path: '/api/v1/quotations', target: config.services.sales, auth: true },
  { path: '/api/v1/orders', target: config.services.sales, auth: true },
  { path: '/api/v1/invoices', target: config.services.sales, auth: true },
  
  // Finance Service Routes
  { path: '/api/v1/finance', target: config.services.finance, auth: true },
  { path: '/api/v1/accounts', target: config.services.finance, auth: true },
  { path: '/api/v1/ledger', target: config.services.finance, auth: true },
  { path: '/api/v1/journals', target: config.services.finance, auth: true },
  
  // HR Service Routes
  { path: '/api/v1/hr', target: config.services.hr, auth: true },
  { path: '/api/v1/employees', target: config.services.hr, auth: true },
  { path: '/api/v1/attendance', target: config.services.hr, auth: true },
  { path: '/api/v1/leaves', target: config.services.hr, auth: true },
  { path: '/api/v1/payroll', target: config.services.hr, auth: true },
  
  // AI Service Routes
  { path: '/api/v1/ai', target: config.services.ai, auth: true },
  { path: '/api/v1/nlp', target: config.services.ai, auth: true },
  { path: '/api/v1/predictions', target: config.services.ai, auth: true },
  { path: '/api/v1/anomalies', target: config.services.ai, auth: true },
];

/**
 * Create proxy middleware for a service
 */
const createServiceProxy = (target: string, path: string): RequestHandler => {
  const proxyOptions: Options = {
    target,
    changeOrigin: true,
    pathRewrite: {
      [`^${path}`]: path.replace('/api/v1', '/api'),
    },
    onProxyReq: (proxyReq: ClientRequest, req: IncomingMessage) => {
      const authReq = req as AuthenticatedRequest;
      // Forward user info to downstream services
      if (authReq.user) {
        proxyReq.setHeader('X-User-Id', authReq.user.userId);
        proxyReq.setHeader('X-User-Email', authReq.user.email);
        proxyReq.setHeader('X-User-Role', authReq.user.role);
        proxyReq.setHeader('X-User-Permissions', JSON.stringify(authReq.user.permissions));
      }

      // Forward request ID
      const requestId = req.headers['x-request-id'];
      if (requestId) {
        proxyReq.setHeader('X-Request-Id', requestId as string);
      }

      logger.debug('Proxying request', {
        target,
        path: req.url,
        method: req.method,
      });
      
      // Fix body for POST/PUT requests
      fixRequestBody(proxyReq, req as Request);
    },
    onProxyRes: (proxyRes: IncomingMessage, req: IncomingMessage, res: ServerResponse) => {
      logger.debug('Proxy response received', {
        target,
        path: req.url,
        statusCode: proxyRes.statusCode,
      });
    },
    onError: (err: Error, req: IncomingMessage, res: ServerResponse) => {
      logger.error('Proxy error', {
        target,
        path: req.url,
        error: err.message,
      });

      // Handle the response properly
      if (!res.headersSent) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'error',
          message: 'Service temporarily unavailable',
          timestamp: new Date().toISOString(),
        }));
      }
    },
  };

  return createProxyMiddleware(proxyOptions);
};

/**
 * Setup all proxy routes
 */
export const setupProxyRoutes = (router: Router): void => {
  routes.forEach((route) => {
    const proxy = createServiceProxy(route.target, route.path);
    
    // Apply proxy to all methods for this path
    router.use(route.path, proxy);
    
    logger.info(`Proxy route configured: ${route.path} -> ${route.target}`);
  });
};

/**
 * Get route configuration
 */
export const getRouteConfig = (path: string): RouteConfig | undefined => {
  return routes.find((route) => path.startsWith(route.path));
};

/**
 * Check if route requires authentication
 */
export const requiresAuth = (path: string): boolean => {
  const route = getRouteConfig(path);
  return route?.auth ?? true;
};

export { routes, RouteConfig };
