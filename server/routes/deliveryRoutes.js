import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { createDeliveryRequest } from "../controllers/DeliveryController.js";

const router = express.Router();

// Allow only buyers to create delivery requests.
function buyerOnly(req, res, next) {
  if (req.user.role !== "buyer") {
    return res.status(403).json({
      message: "Only buyers can perform this action.",
    });
  }

  next();
}

router.post("/", protect, buyerOnly, createDeliveryRequest);

export default router;