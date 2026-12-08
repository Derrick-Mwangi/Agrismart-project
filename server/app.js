
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/authRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";
import enquiryRoutes from "./routes/enquiryRoutes.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import ratingRoutes from "./routes/ratingRoutes.js";
import connectDB from "./config/db.js";

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_URL,
].filter(Boolean);

// Middleware
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// Connect to MongoDB before handling API requests.
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Database connection error:", error.message);

    res.status(503).json({
      message: "Database temporarily unavailable. Please try again.",
    });
  }
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/ratings", ratingRoutes);

// API test endpoint
app.get("/api/test", (req, res) => {
  res.send("AgriSmart API is running");
});

export default app;
