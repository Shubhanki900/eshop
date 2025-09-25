import express from 'express';
import cors from "cors";
import { errorMiddleware } from '@packages/error-handler/error-middleware';
import cookieParser from 'cookie-parser';
import router from './routes/auth.router';
import swaggerUi from "swagger-ui-express";

const swaggerDocument = require("./swagger-output.json");
const app = express();

// CORS middleware first - CORRECTED VERSION
// CORS middleware first - CORRECTED VERSION
app.use(
    cors({
        origin: [
            "http://localhost:3000",        // Frontend
            "http://localhost:8080",        // Gateway
            "http://192.168.213.13:3000",   // Your original IP
            "http://172.31.20.13:3000",     // IP from your logs
            "http://127.0.0.1:3000",
            "http://192.168.1.25:3000",     // Added from gateway config
            "http://10.113.229.13:3000",    // ADD THIS LINE - The missing IP from your error
            // Add wildcard for development (remove in production)
            /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:3000$/,
            /^http:\/\/172\.\d{1,3}\.\d{1,3}\.\d{1,3}:3000$/,
            /^http:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}:3000$/   // ADD THIS LINE - Pattern for 10.x.x.x IPs
        ],
        allowedHeaders: [
            "Authorization", 
            "content-type",
            "Content-Type",
            "Accept",
            "Origin",
            "X-Requested-With",
            "Access-Control-Allow-Origin",
            "X-Forwarded-For",           
            "X-Real-IP",                 
            "X-Forwarded-Host",          
            "X-Forwarded-Proto"          
        ],
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
        credentials: true,
        optionsSuccessStatus: 200 // For legacy browser support
    })
);

// Handle preflight requests
app.options('*', cors());

// Trust proxy for gateway forwarded headers
app.set('trust proxy', 1);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Enhanced request logging middleware for debugging
app.use((req, res, next) => {
    console.log(`\n=== ${new Date().toISOString()} ===`);
    console.log(`Auth Service: ${req.method} ${req.url}`);
    console.log('Origin:', req.headers.origin);
    console.log('User-Agent:', req.headers['user-agent']);
    console.log('X-Forwarded-For:', req.headers['x-forwarded-for']);
    console.log('Authorization:', req.headers.authorization ? 'Present' : 'None');
    console.log('Cookies:', Object.keys(req.cookies).length > 0 ? Object.keys(req.cookies) : 'None');
    
    if (req.method === 'POST' || req.method === 'PUT') {
        console.log('Body keys:', req.body ? Object.keys(req.body) : 'No body');
    }
    
    next();
});

// Routes and other middleware
app.get("/", (req, res) => {
    res.send({ 'message': 'Hello Auth API' });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.json({ 
        message: 'Auth service is healthy!', 
        timestamp: new Date().toISOString(),
        service: 'auth-service',
        version: '1.0.0'
    });
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get("/docs-json", (req, res) => {
    res.json(swaggerDocument);
});

// Your API routes
app.use("/api", router);

// 404 handler for undefined routes
app.use((req, res, next) => {
    console.log(`404 - Route not found: ${req.method} ${req.originalUrl}`);
    const error = new Error(`Route ${req.originalUrl} not found`);
    (error as any).statusCode = 404;
    next(error);
});

// ERROR MIDDLEWARE MUST BE LAST!
app.use(errorMiddleware);

const port = parseInt(process.env.PORT || '6001', 10);
const server = app.listen(port, '0.0.0.0', () => {
    console.log(`\nAuth Service started successfully!`);
    console.log(`Listening at http://localhost:${port}`);
    console.log(`API endpoints: http://localhost:${port}/api`);
    console.log(`Health check: http://localhost:${port}/api/health`);
    console.log(`Swagger Docs: http://localhost:${port}/api-docs`);
    console.log(`\nCORS Origins configured for:`);
    console.log(`   - Frontend: http://localhost:3000`);
    console.log(`   - Gateway: http://localhost:8080`);
    console.log(`   - Development IPs: 192.168.x.x:3000, 172.x.x.x:3000`);
});

server.on("error", (err) => {
    console.error("Auth service error:", err);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down auth service gracefully');
    server.close(() => {
        console.log('Auth service closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down auth service gracefully');
    server.close(() => {
        console.log('Auth service closed');
        process.exit(0);
    });
});