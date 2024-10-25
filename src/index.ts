import express, { Request, Response, NextFunction } from "express";
import admin, { auth } from "firebase-admin";
import cors from "cors";
import dotenv from "dotenv";
import swaggerJsDoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import * as bodyParser from "body-parser";

// Load environment variables
dotenv.config();
const PORT = process.env.PORT || 5000;

const app = express();

// Import serviceAccountKey.json
var serviceAccount = require("../serviceAccountKey.json");

// Firebase Admin Initialization with serviceAccountKey.json
try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL:
      "https://courierapp-85dfe-default-rtdb.europe-west1.firebasedatabase.app", // Replace this with your actual Database URL
  });
  console.log("Firebase Admin Initialized using serviceAccountKey.json");
} catch (error) {
  console.error("Error initializing Firebase Admin:", error);
  process.exit(1); // Exit process if Firebase fails to initialize
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(bodyParser.json());

// Swagger Setup
const swaggerOptions = {
  swaggerDefinition: {
    openapi: "3.0.0",
    info: {
      version: "1.0.0",
      title: "Swagger Demo Project",
      description: "Implementation of Swagger with TypeScript",
      contact: {
        name: "Your Name", // Add your contact name
      },
    },
    servers: [
      {
        url: "http://localhost:5000",
        description: "LocalHost server",
      },
      {
        url: process.env.DEV_URL,
        description: "Development Server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT", // Optional, if you're using JWT
        },
      },
    },
  },
  apis: ["./src/routes/*.ts"], // Path to the API docs
};

// Generate Swagger Docs
const swaggerDocs = swaggerJsDoc(swaggerOptions);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Import Routes
import customerRoutes from "./routes/customer";
import authRoutes from "./routes/auth";
import courierRoutes from "./routes/courier";
import adminRoutes from "./routes/admin";
// Use Routes
app.use("/customer", customerRoutes);
app.use("/auth", authRoutes);
app.use("/courier", courierRoutes);
app.use("/admin", adminRoutes);

// Root Endpoint
app.get("/", (req: Request, res: Response) => {
  res.send(
    "Courier Express Backend is Running! go to <a href='" +
      (process.env.DEV_URL || "http://localhost:5000") +
      "/api-docs'>Swagger /api-docs </a>for more info"
  );
});

// Error Handling Middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: "Internal Server Error" });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

import DeliveryAssign from "./managers/DeliveryAssign";
import NotificationManager from "./managers/Notification";
DeliveryAssign.syncAllUnassignedDeliveries().then(() => {
  DeliveryAssign.checkAllUnassignedDeliveries();
});

NotificationManager.syncTokens();
require("./test");
