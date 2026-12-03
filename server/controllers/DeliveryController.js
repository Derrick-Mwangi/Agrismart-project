
import mongoose from "mongoose";
import Enquiry from "../models/Enquiry.js";
import DeliveryRequest from "../models/DeliveryRequest.js";

export async function createDeliveryRequest(req, res) {
  try {
    const {
      enquiryId,
      pickupLocation,
      destination,
      transportPrice,
    } = req.body;

    // 1. Validate the enquiry ID.
    if (!mongoose.isValidObjectId(enquiryId)) {
      return res.status(400).json({
        message: "Please provide a valid enquiry ID.",
      });
    }

    // 2. Validate pickup and destination.
    if (
      typeof pickupLocation !== "string" ||
      !pickupLocation.trim() ||
      typeof destination !== "string" ||
      !destination.trim()
    ) {
      return res.status(400).json({
        message: "Pickup location and destination are required.",
      });
    }

    // 3. Validate transport price.
    const price = Number(transportPrice);

    if (
      transportPrice === undefined ||
      transportPrice === null ||
      String(transportPrice).trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return res.status(400).json({
        message: "Please provide a valid transport price.",
      });
    }

    // 4. Find the enquiry.
    const enquiry = await Enquiry.findById(enquiryId);

    if (!enquiry) {
      return res.status(404).json({
        message: "Enquiry not found.",
      });
    }

    // 5. Confirm that the logged-in user is the buyer.
    if (enquiry.buyer.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "Only the buyer who created this enquiry can request transport.",
      });
    }

    // 6. Confirm that the purchase price has been agreed.
    if (
      enquiry.status !== "accepted" ||
      enquiry.negotiationStatus !== "agreed"
    ) {
      return res.status(400).json({
        message: "Transport can only be requested after the purchase price is agreed.",
      });
    }

    // 7. Prevent duplicate delivery requests.
    const existingRequest = await DeliveryRequest.findOne({
      enquiry: enquiry._id,
    });

    if (existingRequest) {
      return res.status(409).json({
        message: "A delivery request already exists for this enquiry.",
      });
    }

    // 8. Create the delivery request.
    const deliveryRequest = await DeliveryRequest.create({
      enquiry: enquiry._id,
      buyer: enquiry.buyer,
      farmer: enquiry.farmer,
      pickupLocation: pickupLocation.trim(),
      destination: destination.trim(),
      quantity: enquiry.requestedQuantity,
      transportPrice: price,
    });

    return res.status(201).json({
      message: "Transport request created successfully.",
      deliveryRequest,
    });
  } catch (error) {
    console.error("Error creating delivery request:", error);

    return res.status(500).json({
      message: "Failed to create transport request.",
    });
  }
}
