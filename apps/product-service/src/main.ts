import express from 'express';
import './jobs/product-crone.job';
import cors from "cors";
import { errorMiddleware } from '@packages/error-handler/error-middleware';
import cookieParser from 'cookie-parser';
import router from './routes/product.routes';
import swaggerUi from "swagger-ui-express";

const swaggerDocument = require("./swagger-output.json");

const app = express();

// CORS middleware first
app.use(
    cors({
        origin: [
            "http://localhost:3000",
            "http://localhost:8080",        // Gateway
            "http://192.168.213.13:3000",   // Your original IP
            "http://172.31.20.13:3000",     // IP from your logs
            "http://127.0.0.1:3000",
            // Add wildcard for development (remove in production)
            /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:3000$/,
            /^http:\/\/172\.\d{1,3}\.\d{1,3}\.\d{1,3}:3000$/
        ],
        allowedHeaders: [
            "Authorization", 
            "content-type",
            "Content-Type",
            "Accept",
            "Origin",
            "X-Requested-With",
            "Access-Control-Allow-Origin"
        ],
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
        credentials: true,
        optionsSuccessStatus: 200 // For legacy browser support
    })
);

// Handle preflight requests
app.options('*', cors());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Add request logging middleware for debugging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    console.log('Origin:', req.headers.origin);
    console.log('Headers:', Object.keys(req.headers));
    next();
});

// Routes and other middleware
app.get("/", (req, res) => {
    res.send({ 'message': 'Hello Product API' });
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get("/docs-json", (req, res) => {
    res.json(swaggerDocument);
});

// Your API routes
app.use("/api", router);

// 404 handler for undefined routes
app.use((req, res, next) => {
    const error = new Error(`Route ${req.originalUrl} not found`);
    (error as any).statusCode = 404;
    next(error);
});

// ERROR MIDDLEWARE MUST BE LAST!
app.use(errorMiddleware);

const port = parseInt(process.env.PORT || '6002', 10);
const server = app.listen(port, '0.0.0.0', () => {
    console.log( `Product service is running at http://localhost:${ port }/api` );
    console.log(`Swagger Docs available at http://localhost:${port}/api-docs`);
    
});

server.on("error", (err) => {
    console.log("server error:", err);
});