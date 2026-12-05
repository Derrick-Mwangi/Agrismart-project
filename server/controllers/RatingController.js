import mongoose from "mongoose";
import DeliveryRequest from "../models/DeliveryRequest.js";
import Rating from "../models/Rating.js";
import { submitOffer } from "./EnquiryController.js";

export async function createRating(req, res) {
  try {
    const { deliveryId, revieweeId, score, comment = "" } = req.body ?? {};

    if (
      !mongoose.isValidObjectId(deliveryId) ||
      !mongoose.isValidObjectId(revieweeId)
    ) {
      return res.status(400).json({
        message: "Please provide valid delivery and reviewee IDs.",
      });
    }

    const numericScore = Number(score);
    if (
      score === undefined ||
      score === null ||
      String(score).trim() === "" ||
      !Number.isInteger(numericScore) ||
      numericScore < 1 ||
      numericScore > 5
    ) {
      return res.status(400).json({
        message: "Rating score must be an integer from 1 to 5.",
      });
    }

    if (typeof comment !== "string" || comment.trim().length > 500) {
      return res.status(400).json({
        message: "Comment must be a string of 500 characters or fewer.",
      });
    }

    if (req.user.userId === revieweeId) {
      return res.status(400).json({
        message: "You cannot rate yourself.",
      });
    }

    const delivery = await DeliveryRequest.findById(deliveryId);
    if (!delivery) {
      return res.status(404).json({
        message: "Delivery request not found.",
      });
    }

    if (delivery.status !== "delivered") {
      return res.status(400).json({
        message: "A delivery can only be rated after it has been delivered.",
      });
    }

    const participants = [
      delivery.buyer.toString(),
      delivery.farmer.toString(),
      delivery.driver?.toString(),
    ].filter(Boolean);

    if (
      !participants.includes(req.user.userId) ||
      !participants.includes(revieweeId)
    ) {
      return res.status(403).json({
        message: "Only participants in this delivery can rate one another.",
      });
    }

    const rating = await Rating.create({
      delivery: delivery._id,
      reviewer: req.user.userId,
      reviewee: revieweeId,
      score: numericScore,
      comment: comment.trim(),
    });

    return res.status(201).json({
      message: "Rating submitted successfully.",
      rating,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already rated this person for this delivery.",
      });
    }

    console.error("Error creating rating:", error);
    return res.status(500).json({
      message: "Failed to submit rating.",
    });
  }
}

// GET  all ratings received by a user 
export const getUserRatings = async (req, res) => {
  try {
    const {userId} = req.params;

    // Validate user ID
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({message: "Invalid user ID."});
    }

    // Retrieve rating and populate reviewer details
    const ratings = await Rating.find({reviewee: userId})
      .populate("reviewer", "name role")
      .sort({ createdAt: -1});

    //Calculate total reviews
    const totalReviews = ratings.length;

    // Calculate average rating
    const totalScore = ratings.reduce(
      (sum, rating) => sum + rating.score,
      0
        );

      const averageRating =
      totalReviews > 0
        ? Number((totalScore / totalReviews).toFixed(1))
        : 0;
      return res.status(200).json({
        userId,
        totalReviews,
        averageRating,
        ratings,
      });
  } catch (error) {
    console.error("Get user ratings error:", error);

    return res.status(500).json({
      message: "Server error while retrieving ratings.",
    });
  }
};