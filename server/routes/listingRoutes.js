import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import upload from "../config/upload.js";

import {
    getAllListings,
    getMyListings,
    getListingById,
    createListing,
    updateListing,
    deleteListing,
} from "../controllers/listingController.js";

const router = express.Router();

// Allow only authenticated farmers to create listings 
function farmerOnly (req,res,next) {
    if (req.user.role !== "farmer" ) {
        return res.status(403).json({
            message:"Only farmers can perform this action.",
        });
    }

    next();
}

// Handle image upload errors
function handleListingImageUpload(req,res,next) {
    upload.single("image")(req, res, (error) => {
        if (error) {
            const status = 
            error.code === "LIMIT_FILE_SIZE" ? 413 :400;

            return res.status(status).json({
                message: 
                status === 413
                ? "Image must not exceed 5 MB."
                : error.message || "Invalid image upload.",
            });
        }

        next();
    });
}

// GET routes
// Get all Listing (public)
router.get("/" , getAllListings);

// Get the logged-in farmer's listings (protected)
router.get("/mine", protect, getMyListings);

// Get one listing by ID (public).
router.get( "/:id", getListingById);

// POST route
router.post(
"/",
protect,
farmerOnly,
handleListingImageUpload,
createListing
);

// PUT route
router.put(
    "/:id",
    protect,
    farmerOnly,
    updateListing
);

// DELETE route
router.delete(
    "/:id",
    protect,
    farmerOnly,
    deleteListing
)

export default router;