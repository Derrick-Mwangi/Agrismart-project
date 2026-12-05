import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";
import enquiryRoutes from "./routes/enquiryRoutes.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import ratingRoutes from "./routes/ratingRoutes.js";

const app = express();
const PORT = 5000;

// Middleware
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());
app.use(express.static("public"));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/enquiries" , enquiryRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/ratings", ratingRoutes);

// API test endpoint
app.get("/api/test", (req, res) => {
  res.send("AgriSmart API is running");
});

// Start server after connecting to MongoDB.
async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
