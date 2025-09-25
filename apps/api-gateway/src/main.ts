import express from 'express';
import cors from "cors";
import proxy from "express-http-proxy";
import morgan from "morgan";
import rateLimit from 'express-rate-limit';
import cookieParser from "cookie-parser";
import initializeSiteConfig from './libs/initializeSiteconfig';

const app = express();

// Enhanced CORS configuration
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);
      
      const allowedOrigins = [
        "http://localhost:3000",
        "http://192.168.213.13:3000",
        "http://172.31.20.13:3000",
        "http://127.0.0.1:3000",
        "http://192.168.1.25:3000",
        "http://10.113.229.13:3000",
      ];
      
      // Check if origin is in allowed list or matches development patterns
      if (allowedOrigins.includes(origin) || 
          /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:3000$/.test(origin) ||
          /^http:\/\/172\.\d{1,3}\.\d{1,3}\.\d{1,3}:3000$/.test(origin) ||
          /^http:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}:3000$/.test(origin)) {
        callback(null, true);
      } else {
        console.log('CORS blocked origin:', origin);
        callback(new Error('Not allowed by CORS'));
      }
    },
    allowedHeaders: [
      "Authorization", 
      "content-type",
      "Content-Type",
      "Accept",
      "Origin",
      "X-Requested-With",
      "Access-Control-Allow-Origin",
      "X-Forwarded-For",
      "X-Real-IP"
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    credentials: true,
    optionsSuccessStatus: 200
  })
);

// Handle preflight requests explicitly
app.options('*', cors());

app.use(morgan("dev"));
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ limit: "100mb", extended: true }));
app.use(cookieParser());
app.set("trust proxy", 1);

// Enhanced request logging middleware
app.use((req, res, next) => {
  console.log(`\n=== ${new Date().toISOString()} ===`);
  console.log(`Gateway: ${req.method} ${req.url}`);
  console.log('Origin:', req.headers.origin);
  console.log('Content-Type:', req.headers['content-type']);
  console.log('User-Agent:', req.headers['user-agent']);
  console.log('Cookies:', Object.keys(req.cookies).length > 0 ? req.cookies : 'None');
  
  if (req.method === 'POST' || req.method === 'PUT') {
    console.log('Body keys:', req.body ? Object.keys(req.body) : 'No body');
  }
  
  next();
});

// Apply rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: (req: any) => (req.user ? 1000 : 100),
  message: { error: "Too many requests, please try again later!" },
  standardHeaders: true,
  legacyHeaders: true,
  keyGenerator: (req: any) => req.ip,
  handler: (req, res) => {
    console.log('Rate limit exceeded for IP:', req.ip);
    res.status(429).json({ error: "Too many requests, please try again later!" });
  }
});

app.use(limiter);

// Health check endpoint
app.get('/gateway-health', (req, res) => {
  res.json({ 
    message: 'Gateway is healthy!', 
    timestamp: new Date().toISOString(),
    services: {
      auth: 'http://localhost:6001',
      product: 'http://localhost:6002'
    }
  });
});

// Error handling middleware for proxy errors
const handleProxyError = (serviceName: string) => {
  return function (err: any, res: any, next: any) {
    console.error(`${serviceName} Proxy Error:`, {
      message: err.message,
      code: err.code,
      stack: err.stack
    });
    
    if (!res.headersSent) {
      res.status(503).json({ 
        error: 'Service Unavailable', 
        message: `Unable to reach ${serviceName} service`,
        details: process.env.NODE_ENV === 'development' ? err.message : undefined,
        timestamp: new Date().toISOString()
      });
    }
  };
};

// FIXED: Improved proxy configuration with better header forwarding
const createProxyMiddleware = (target: string, pathResolver?: (req: any) => string) => {
  return proxy(target, {
    proxyReqPathResolver: pathResolver || function (req) {
      return req.url;
    },
    proxyReqOptDecorator: function(proxyReqOpts, srcReq) {
      // FIXED: Ensure headers object exists and is properly typed
      if (!proxyReqOpts.headers) {
        proxyReqOpts.headers = {};
      }
      
      // Type assertion to help TypeScript understand headers is defined
      const headers = proxyReqOpts.headers as Record<string, any>;
      
      // CRITICAL FIX: Properly forward the cookie header
      if (srcReq.headers.cookie) {
        headers['cookie'] = srcReq.headers.cookie;
        console.log('🍪 Forwarding cookies:', srcReq.headers.cookie.substring(0, 100) + '...');
      }
      
      // Forward other important headers
      const headersToForward = [
        'authorization', 
        'content-type', 
        'accept',
        'user-agent',
        'x-forwarded-for',
        'x-real-ip'
      ] as const;
      
      headersToForward.forEach(header => {
        if (srcReq.headers[header]) {
          headers[header] = srcReq.headers[header];
        }
      });
      
      // Add forwarded information
      if (srcReq.headers.host) {
        headers['x-forwarded-host'] = srcReq.headers.host;
      }
      if (srcReq.protocol) {
        headers['x-forwarded-proto'] = srcReq.protocol;
      }
      if (srcReq.originalUrl) {
        headers['x-original-url'] = srcReq.originalUrl;
      }
      
      console.log('📤 Headers being forwarded:', {
        cookie: headers.cookie ? 'YES (length: ' + headers.cookie.length + ')' : 'NO',
        authorization: headers.authorization ? 'YES' : 'NO',
        contentType: headers['content-type'] || 'None'
      });
      
      return proxyReqOpts;
    },
    // ADDED: Better error handling and response logging
    userResDecorator: function(proxyRes, proxyResData, userReq, userRes) {
      if (proxyRes.statusCode && proxyRes.statusCode >= 400) {
        console.log(`Service error response:`, {
          status: proxyRes.statusCode,
          url: userReq.url,
          method: userReq.method,
          body: proxyResData.toString()
        });
      }
      return proxyResData;
    },
    timeout: 30000
  });
};

// Product service proxy
app.use('/product', createProxyMiddleware("http://localhost:6002"));

// Specific route for refresh token endpoints
app.use('/auth/api/refresh-token-user', createProxyMiddleware(
  "http://localhost:6001", 
  (req) => {
    const newPath = '/api/refresh-token-user';
    console.log(`Refresh token user proxy - Original: ${req.url} -> Rewritten: ${newPath}`);
    return newPath;
  }
));

app.use('/auth/api/refresh-token-seller', createProxyMiddleware(
  "http://localhost:6001", 
  (req) => {
    const newPath = '/api/refresh-token-seller';
    console.log(`Refresh token seller proxy - Original: ${req.url} -> Rewritten: ${newPath}`);
    return newPath;
  }
));

// Main API proxy for auth service
app.use('/api', createProxyMiddleware(
  "http://localhost:6001",
  (req) => {
    const newPath = '/api' + req.url;
    console.log(`API proxy - Original: ${req.url} -> Rewritten: ${newPath}`);
    return newPath;
  }
));

// Fallback proxy - catch any remaining requests
app.use('/', createProxyMiddleware("http://localhost:6001"));

// Global error handler
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Gateway Error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method
  });
  
  if (!res.headersSent) {
    res.status(500).json({
      error: 'Internal Gateway Error',
      message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
      timestamp: new Date().toISOString()
    });
  }
});

const port = process.env.PORT || 8080;
const server = app.listen(port, () => {
  console.log(`\nGateway Server started successfully!`);
  console.log(`Listening at http://localhost:${port}`);
  console.log(`Health check: http://localhost:${port}/gateway-health`);
  console.log(`\nService Routes:`);
  console.log(`   Auth Service: /api/* -> http://localhost:6001/api/*`);
  console.log(`   Product Service: /product/* -> http://localhost:6002/*`);
  console.log(`   Refresh Token User: /auth/api/refresh-token-user -> http://localhost:6001/api/refresh-token-user`);
  console.log(`   Refresh Token Seller: /auth/api/refresh-token-seller -> http://localhost:6001/api/refresh-token-seller`);
  
  try {
    initializeSiteConfig();
    console.log("Site config initialized successfully!");
  } catch (error) {
    console.error("Failed to initialize site config:", error);
  }
});

server.on('error', (error) => {
  console.error('Gateway server error:', error);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Gateway server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Gateway server closed');
    process.exit(0);
  });
});