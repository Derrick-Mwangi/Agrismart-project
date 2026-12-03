
import express from "express";
import { protect } from "../middleware/authMiddleware.js";

import {
  createEnquiry,
  getBuyerEnquiries,
  getFarmerEnquiries,
  updateEnquiryStatus,
  submitOffer,
  respondToOffer,
  buyerRespondToOffer,
} from "../controllers/EnquiryController.js";

const router = express.Router();

function buyerOnly(req, res, next) {
  if (req.user.role !== "buyer") {
    return res.status(403).json({
      message: "Only buyers can perform this action.",
    });
  }

  next();
}

function farmerOnly(req, res, next) {
  if (req.user.role !== "farmer") {
    return res.status(403).json({
      message: "Only farmers can perform this action.",
    });
  }

  next();
}

router.post("/", protect, buyerOnly, createEnquiry);

router.post("/:id/offer", protect, buyerOnly,submitOffer);

router.get("/buyer", protect, buyerOnly, getBuyerEnquiries);

router.get("/farmer", protect, farmerOnly, getFarmerEnquiries);

router.patch(
  "/:id/status",
  protect,
  farmerOnly,
  updateEnquiryStatus
);

router.patch("/:id/offer-response", protect, farmerOnly, respondToOffer);

router.patch("/:id/buyer-response", protect, buyerOnly, buyerRespondToOffer);

export default router;
