export interface RequestContext {
  userId?: string;
  userRole?: string;
  permissions?: string[];
  correlationId: string;
  userAgent?: string;
  ip?: string;
}

export interface LogEntry {
  level: 'error' | 'warn' | 'info' | 'debug';
  message: string;
  timestamp: string;
  context?: RequestContext;
  metadata?: Record<string, any>;
  stack?: string;
}

export interface MetricEntry {
  name: string;
  value: number;
  type: 'counter' | 'gauge' | 'histogram';
  labels?: Record<string, string>;
  timestamp: string;
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
  constraints?: Record<string, string>;
}
