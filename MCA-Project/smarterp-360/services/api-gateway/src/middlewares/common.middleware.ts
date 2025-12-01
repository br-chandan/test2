import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';

export interface RequestWithId extends Request {
  requestId?: string;
  correlationId?: string;
  startTime?: number;
}

/**
 * Request ID Middleware
 * Adds unique request ID and correlation ID to each request
 */
export const requestIdMiddleware = (
  req: RequestWithId,
  res: Response,
  next: NextFunction
): void => {
  // Get or generate request ID
  req.requestId = (req.headers['x-request-id'] as string) || uuidv4();
  
  // Get or generate correlation ID (for distributed tracing)
  req.correlationId = (req.headers['x-correlation-id'] as string) || req.requestId;
  
  // Add start time for response time calculation
  req.startTime = Date.now();

  // Add headers to response
  res.setHeader('X-Request-ID', req.requestId);
  res.setHeader('X-Correlation-ID', req.correlationId);

  next();
};

/**
 * Request Logger Middleware
 * Logs incoming requests and outgoing responses
 */
export const requestLogger = (
  req: RequestWithId,
  res: Response,
  next: NextFunction
): void => {
  // Log request
  logger.info('Incoming request', {
    requestId: req.requestId,
    method: req.method,
    path: req.path,
    query: req.query,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });

  // Log response when finished
  res.on('finish', () => {
    const duration = req.startTime ? Date.now() - req.startTime : 0;
    
    const logData = {
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
    };

    if (res.statusCode >= 400) {
      logger.warn('Request completed with error', logData);
    } else {
      logger.info('Request completed', logData);
    }
  });

  next();
};

/**
 * Error Handler Middleware
 * Catches and formats all errors
 */
export const errorHandler = (
  err: Error & { status?: number; code?: string },
  req: RequestWithId,
  res: Response,
  next: NextFunction
): void => {
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';

  logger.error('Error occurred', {
    requestId: req.requestId,
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  res.status(status).json({
    status: 'error',
    message: status === 500 ? 'Internal Server Error' : message,
    code: err.code,
    requestId: req.requestId,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Not Found Handler
 * Handles 404 errors for undefined routes
 */
export const notFoundHandler = (
  req: RequestWithId,
  res: Response,
  next: NextFunction
): void => {
  logger.warn('Route not found', {
    requestId: req.requestId,
    method: req.method,
    path: req.path,
  });

  res.status(404).json({
    status: 'error',
    message: 'Resource not found',
    path: req.path,
    requestId: req.requestId,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Security Headers Middleware
 * Adds additional security headers
 */
export const securityHeaders = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.removeHeader('X-Powered-By');
  next();
};

export default {
  requestIdMiddleware,
  requestLogger,
  errorHandler,
  notFoundHandler,
  securityHeaders,
};
