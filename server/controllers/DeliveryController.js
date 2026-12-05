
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


// GET  /api/deliveries/available
// Drivers can view delivery requests waiting for a driver.
export async function getAvailableDeliveries(req,res) {
  try {
    const deliveries= await DeliveryRequest.find({
      status: "pending",
      driver: null,
    })
     .populate("buyer", "name phone location")
     .populate("farmer", "name phone location")
     .populate("enquiry", "requestedQuantity agreedPrice");

    return res.status(200).json({
      count: deliveries.length,
      deliveries,
    });
  } catch (error) {
    console.error("Error fetching available deliveries:", error);

    return res.status(500).json({
      message: "Failed to fetch available deliveries.",
    });
  }
}

// PATCH  /api/deliveries/:id/accept
// A driver accepts an available delivery request.
export async function acceptDeliveryRequest(req,res) {
  try {
    const {id} = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Please provide a valid delivery request ID.",
      });
    }

    // Automatically assign the request to one driver only.
    const delivery =await DeliveryRequest.findOneAndUpdate(
      {
        _id: id,
        status: "pending",
        driver: null,
      },
      {
        $set: {
          driver : req.user.userId,
          status: "accepted",
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    )
      .populate("buyer","name phone location")
      .populate("farmer","name phone location")
      .populate("driver","name phone ")
      .populate("enquiry", "requestedQuantity agreedPrice");

    if (!delivery) {
      return res.status(409).json({
        message: "This delivery request is no longer available.",
      });
    }

    return res.status(200).json({
      message: "Delivery request accepted successfully.",
      delivery,
    });
  } catch (error) {
     console.error("Error accepting delivery request:", error);

     return res.status(500).json({
      message: "Failed to accept delivery request.",
     });
  }
}


export async function updateDeliveryStatus(req, res) {
  try {
    const { id } = req.params;
    const status = req.body?.status;

    if (typeof status !== "string" || !status.trim()) {
      return res.status(400).json({
        message: "Please provide a delivery status.",
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Please provide a valid delivery request ID.",
      });
    }

    const allowedTransitions = {
      accepted: "picked_up",
      picked_up: "in_transit",
      in_transit: "delivered",
    };

    const delivery = await DeliveryRequest.findById(id);

    if (!delivery) {
      return res.status(404).json({
        message: "Delivery request not found.",
      });
    }

    // Confirm that this delivery belongs to the logged-in driver.
    if (!delivery.driver || delivery.driver.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "You are not assigned to this delivery.",
      });
    }

    // Confirm that the requested status follows the correct sequence.
    if (allowedTransitions[delivery.status] !== status) {
      return res.status(400).json({
        message: "Invalid delivery status transition.",
      });
    }

    delivery.status = status;
    await delivery.save();

    return res.status(200).json({
      message: "Delivery status updated successfully.",
      delivery,
    });
  } catch (error) {
    console.error("Error updating delivery status:", error);

    return res.status(500).json({
      message: "Failed to update delivery status.",
    });
  }
}

// GET /api/deliveries/my-deliveries
// Drivers view deliveries assigned to their account.
export async function getMyDeliveries(req,res) {
  try {
    const deliveries = await DeliveryRequest.find({
      driver: req.user.userId,
    })
      .populate("buyer", "name phone location")
      .populate("farmer", "name phone location")
      .populate("enquiry", "requestedQuantity agreedPrice")
      .sort({ createdAt: -1});

    return res.status(200).json({
      count: deliveries.length,
      deliveries,
    });
  } catch (error) {
    console.error("Error fetching driver deliveries:", error);

    return res.status(500).json({
      message: "Failed to fetch your deliveries.",
    });
  }
}

// GET /api/deliveries/buyer
// Buyer view delivery requests associated with their account
export async function getBuyerDeliveries(req,res) {
  try {
    const deliveries = await DeliveryRequest.find({
      buyer: req.user.userId,
    })
      .populate("driver" , "name phone")
      .populate("farmer" , "name phone location")
      .populate("enquiry" , "requestedQuantity agreedPrice")
      .sort({ createdAt: -1});

    return res.status(200).json({
      count: deliveries.length,
      deliveries,
    });
  } catch (error) {
    console.error("Error fetching buyer deliveries:", error);

    return res.status(500).json({
      message: "Failed to fetch your deliveries.",
    });
  }
}

// GET /api/deliveries/farmer
// Farmers view delivery requests associated with their account .
export async function getFarmerDeliveries(req,res) {
  try {
    const deliveries = await DeliveryRequest.find({
      farmer: req.user.userId,
    })
      .populate("buyer", "name phone location")
      .populate("driver", "name phone")
      .populate("enquiry", "requestedQuantity agreedPrice")
      .sort({ createdAt: -1});

    return res.status(200).json({
      count: deliveries.length,
      deliveries,
    });
  } catch(error) {
    console.error("Error fetching farmer deliveries:", error);

    return res.status(500).json({
      message: "Failed to fetch your deliveries.",
    });
  }
}