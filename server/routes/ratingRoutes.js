import express from "express";
import  {protect} from "../middleware/authMiddleware.js";
import {
     createRating,
    getUserRatings,
} from "../controllers/RatingController.js";

const router = express.Router();

//Submit a rating 
router.post("/", protect, createRating);

// Retrieve rating received by a user
router.get("/user/:userId", getUserRatings);

export default router;