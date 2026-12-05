import express from "express";
import {protect} from "../middleware/authMiddleware.js";

import {
    createDeliveryRequest,
    getAvailableDeliveries,
    acceptDeliveryRequest,
    updateDeliveryStatus,
    getMyDeliveries,
    getBuyerDeliveries,
    getFarmerDeliveries, 
} from "../controllers/DeliveryController.js";

const router = express.Router();

// Only farmers can create delivery requests
function farmerOnly(req,res, next) {
    if (req.user.role !== "farmer") {
        return res.status(403).json({
            message: "Only farmers can perform this action.",
        });
    }

    next();
}

// Only buyers can  create delivery requests
function buyerOnly(req, res, next) {
    if ( req.user.role !== "buyer" ) {
         return res.status(403).json({
            message: "Only buyers can  perform this action.",
         });
    }

    next();
}

// Only drivers can access driver delivery features.
function driverOnly(req,res,next) {
    if (req.user.role !== "driver" ) {
        return res.status(403).json({
           message: "Only drivers can perform this action", 
        });
    }

    next();
}

// Buyer creates a transport request.
router.post("/", protect, buyerOnly, createDeliveryRequest);

// Delivery view requests awaiting a driver.
router.get("/available", protect, driverOnly,getAvailableDeliveries);

// Driver views deliveries assigend to them 
router.get("/my-deliveries", protect,driverOnly,getMyDeliveries);

// Buyer view their delivery requests
router.get("/buyer", protect, buyerOnly, getBuyerDeliveries);

//Farmer view their delivery requests
router.get("/farmer", protect, farmerOnly, getFarmerDeliveries);

// Driver accepts an available request.
router.patch("/:id/accept", protect, driverOnly, acceptDeliveryRequest);

router.patch("/:id/status", protect, driverOnly, updateDeliveryStatus);

export default router;