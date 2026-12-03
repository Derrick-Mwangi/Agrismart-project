import mongoose from "mongoose";
import Enquiry from "../models/Enquiry.js";
import WasteListing from "../models/WasteListing.js";


// POST /api/enquiries
// A buyer submits an enquiry about a waste listing.
export async function createEnquiry(req, res) {
  try {
    const { listingId, message, requestedQuantity } = req.body;

    if (
      !listingId ||
      !mongoose.isValidObjectId(listingId) ||
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 1000
    ) {
      return res.status(400).json({
        message: "Please provide a valid listing ID and message.",
      });
    }

    const quantity = Number(requestedQuantity);

    if (
      requestedQuantity === undefined ||
      requestedQuantity === null ||
      String(requestedQuantity).trim() === "" ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        message: "Requested quantity must be greater than zero.",
      });
    }

    const listing = await WasteListing.findById(listingId);

    if (!listing) {
      return res.status(404).json({
        message: "Waste listing not found.",
      });
    }

    if (listing.farmer.toString() === req.user.userId) {
      return res.status(400).json({
        message: "You cannot enquire about your own listing.",
      });
    }

    const enquiry = await Enquiry.create({
      listing: listing._id,
      buyer: req.user.userId,
      farmer: listing.farmer,
      message: message.trim(),
      requestedQuantity: quantity,
    });

    return res.status(201).json({
      message: "Enquiry submitted successfully.",
      enquiry,
    });
  } catch (error) {
    console.error("Error creating enquiry:", error.message);

    return res.status(500).json({
      message: "Failed to submit enquiry.",
    });
  }
}

// GET /api/enquiries/buyer
// Retrieve enquiries submitted by the logged-in buyer.
export async function getBuyerEnquiries(req, res) {
  try {
    const enquiries = await Enquiry.find({
      buyer: req.user.userId,
    })
      .populate("listing", "type category price unit location image")
      .populate("farmer", "name location")
      .sort({ createdAt: -1 });

    return res.status(200).json({ enquiries });
  } catch (error) {
    console.error("Error fetching buyer enquiries:", error.message);

    return res.status(500).json({
      message: "Failed to fetch your enquiries.",
    });
  }
}

// GET /api/enquiries/farmer
// Retrieve enquiries received by the logged-in farmer.
export async function getFarmerEnquiries(req, res) {
  try {
    const enquiries = await Enquiry.find({
      farmer: req.user.userId,
    })
      .populate("listing", "type category price unit location image")
      .populate("buyer", "name location")
      .sort({ createdAt: -1 });

    return res.status(200).json({ enquiries });
  } catch (error) {
    console.error("Error fetching farmer enquiries:", error.message);

    return res.status(500).json({
      message: "Failed to fetch received enquiries.",
    });
  }
}

// PATCH /api/enquiries/:id/status
// A farmer accepts or rejects an enquiry.
export async function updateEnquiryStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid enquiry ID.",
      });
    }

    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be accepted or rejected.",
      });
    }

    const enquiry = await Enquiry.findById(id);

    if (!enquiry) {
      return res.status(404).json({
        message: "Enquiry not found.",
      });
    }

    if (enquiry.farmer.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "You are not authorized to manage this enquiry.",
      });
    }

    if (enquiry.status !== "pending") {
      return res.status(400).json({
        message: "Only pending enquiries can be updated.",
      });
    }

    enquiry.status = status;
    await enquiry.save();

    return res.status(200).json({
      message: `Enquiry ${status} successfully.`,
      enquiry,
    });
  } catch (error) {
    console.error("Error updating enquiry:", error.message);

    return res.status(500).json({
      message: "Failed to update enquiry.",
    });
  }
}

export const submitOffer = async (req,res) => {
  try {
    const {id} = req.params;
    const { pricePerUnit, message} = req.body;

    // 1. Validate the enquiry ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid enquiry ID.",
      });
    }

    // 2. Validate the offered price
    const offerPrice = Number(pricePerUnit);

    if(
      pricePerUnit === undefined || 
      pricePerUnit === null ||
      pricePerUnit === "" ||
      !Number.isFinite(offerPrice) ||
      offerPrice <=0
    ) {
      return res.status(400).json({
        message: "Please provide a valid offer price greater than zero."
      });
    }

    // 3. Find the enquiry 
    const enquiry = await Enquiry.findById(id);

    if (!enquiry) {
      return res.status(404).json({
        message: "Enquiry not found. ",
      });
    }

    // 4. Ensure the logged-in user is the buyer
    if (enquiry.buyer.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "Only the buyer who created this enquiry can submit an offer.",
      });
    }

    // 5. Only accepted enquiries can enter price negotiation
    if (enquiry.status !== "accepted") {
      return res.status(400).json({
        message: "The farmer must accept the enquiry before the price negotiation begins.",
      });
    }

    // 6. Ensure negotiation has not already started or ended
    if (enquiry.negotiationStatus !== "not_started") {
      return res.status(400).json({
        message: "Price negotiation has already started or ended.",
      });
    }

    // 7. Add the buyer's offer to the offer history
    enquiry.offerHistory.push({
      offeredBy: req.user.userId,
      pricePerUnit: offerPrice,
      message: message?.trim() || "",
      response: "pending",
    });

    // 8. Wait for the farmer's response
    enquiry.negotiationStatus = "awaiting_farmer";

    await enquiry.save();

    return res.status(201).json({
      message: "Your offer has been submitted successfully.",
      enquiry,
    });
  } catch (error) {
    console.error("Submit offer error:", error);

    return res.status(500).json({
      message: "Unable to submit your offer.",
    });
  }
};

// submit offer- allows the farmer to respond to offer
export const respondToOffer = async (req, res) => {
   try {
    const {id} = req.params;
    const {action, pricePerUnit, message} = req.body;

    // 1. Validate the enquiry ID
    if(!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid enquiry ID.",
      });
    }

    // 2. Validate the requested action 
    const validActions = ["accept", "reject", "counter"];

    if(!validActions.includes(action) ) {
      return res.status(400).json({
        message: "Action must be accept, reject, or counter.",
      });
    }

    // 3. Validate the optional message
    if (message !== undefined && typeof message !== "string") {
      return res.status(400).json({
        message: "Message must be text.",
      });
    }

    if (message && message.trim().length > 500) {
      return res.status(400).json({
        message: "Message cannot exceed 500 characters.",
      });
    }

    //4. Find the enquiry 
    const enquiry = await Enquiry.findById(id);

    if (!enquiry) {
      return res.status(404).json({
        message: "Enquiry not found.",
      });
    }

    //5. Confirm that the logged-in farmer owns  this enquiry
    if (enquiry.farmer.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "You are not authorized to respond to this enquiry.",
      });
    }

    // 6. Confirm the enquiry was accepted 
    if (enquiry.status !== "accepted") {
      return res.status(400).json({
        message:"Only accepted enquiries can enter price negotiation.",
      });
    }

    // 7. Confirm the farmer is expected to respond 
    if (enquiry.negotiationStatus !== "awaiting_farmer") {
      return res.status(400).json({
        message: "There is no offer currently awaiting your response.",
      });
    }

    // 8. Find the latest pending offer
    const pendingOffer = [... enquiry.offerHistory]
      .reverse()
      .find((offer) => offer.response === "pending");

      if (!pendingOffer) {
        return res.status(400).json({
          message: "No pending offer was found.",
        });
      }

      // 9. Handle the farmer's decision
     if (action === "accept") {
        pendingOffer.response = "accepted";
        enquiry.agreedPrice = pendingOffer.pricePerUnit;
        enquiry.negotiationStatus = "agreed";
      }

      if (action === "reject") {
         pendingOffer.response = "rejected";
         enquiry.negotiationStatus = "declined"
      }

      if (action === "counter") {
         const counterPrice = Number(pricePerUnit);

         if (
          pricePerUnit === undefined || 
          pricePerUnit === null || 
          pricePerUnit === "" ||
          !Number.isFinite(counterPrice) ||
          counterPrice <= 0
         ) {
          return res.status(400).json({
            message: "Please provide a valid counteroffer price greater than zero.",
          });
         }

         // Mark the buyer's offer as countered
         pendingOffer.response = "countered";

         // Add the farmer's counteroffer
         enquiry.offerHistory.push({
            offeredBy: req.user.userId,
            pricePerUnit: counterPrice,
            message: message?.trim() || "",
            response: "pending",
         });

         enquiry.negotiationStatus = "awaiting_buyer";
      }

     // 10. Save the changes 
     await enquiry.save();

     return res.status(200).json({
      message: 
        action === "accept"
        ? "Offer accepted successfully."
        : action === "reject"
        ? "Offer rejected successfully."
        : "Counteroffer submitted successfully.",
      enquiry,
     });
   } catch (error) {
    console.error("Respond to offer error:", error);

    return res.status(500).json({
      message:"Unable to process your response."
    });
   }
};


export const buyerRespondToOffer = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, pricePerUnit, message } = req.body;

    // 1. Validate enquiry ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid enquiry ID.",
      });
    }

    // 2. Validate action
    const validActions = ["accept", "reject", "counter"];

    if (!validActions.includes(action)) {
      return res.status(400).json({
        message: "Action must be accept, reject, or counter.",
      });
    }

    // 3. Validate message
    if (message !== undefined && typeof message !== "string") {
      return res.status(400).json({
        message: "Message must be text.",
      });
    }

    if (message && message.trim().length > 500) {
      return res.status(400).json({
        message: "Message cannot exceed 500 characters.",
      });
    }

    // 4. Find enquiry
    const enquiry = await Enquiry.findById(id);

    if (!enquiry) {
      return res.status(404).json({
        message: "Enquiry not found.",
      });
    }

    // 5. Confirm buyer ownership
    if (enquiry.buyer.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "You are not authorised to respond to this enquiry.",
      });
    }

    // 6. Confirm enquiry is accepted
    if (enquiry.status !== "accepted") {
      return res.status(400).json({
        message: "Only accepted enquiries can enter price negotiation.",
      });
    }

    // 7. Confirm buyer is expected to respond
    if (enquiry.negotiationStatus !== "awaiting_buyer") {
      return res.status(400).json({
        message: "There is no counteroffer awaiting your response.",
      });
    }

    // 8. Find latest pending offer
    const pendingOffer = [...enquiry.offerHistory]
      .reverse()
      .find((offer) => offer.response === "pending");

    if (!pendingOffer) {
      return res.status(400).json({
        message: "No pending counteroffer was found.",
      });
    }

    // 9. Process buyer's decision
    if (action === "accept") {
      pendingOffer.response = "accepted";
      enquiry.agreedPrice = pendingOffer.pricePerUnit;
      enquiry.negotiationStatus = "agreed";
    }

    if (action === "reject") {
      pendingOffer.response = "rejected";
      enquiry.negotiationStatus = "declined";
    }

    if (action === "counter") {
      const counterPrice = Number(pricePerUnit);

      if (
        pricePerUnit === undefined ||
        pricePerUnit === null ||
        pricePerUnit === "" ||
        !Number.isFinite(counterPrice) ||
        counterPrice <= 0
      ) {
        return res.status(400).json({
          message: "Please provide a valid counteroffer price greater than zero.",
        });
      }

      pendingOffer.response = "countered";

      enquiry.offerHistory.push({
        offeredBy: req.user.userId,
        pricePerUnit: counterPrice,
        message: message?.trim() || "",
        response: "pending",
      });

      enquiry.negotiationStatus = "awaiting_farmer";
    }

    // 10. Save enquiry
    await enquiry.save();

    return res.status(200).json({
      message:
        action === "accept"
          ? "Farmer's counteroffer accepted."
          : action === "reject"
            ? "Farmer's counteroffer rejected."
            : "Your counteroffer has been submitted.",
      enquiry,
    });
  } catch (error) {
    console.error("Buyer response error:", error);

    return res.status(500).json({
      message: "Unable to process your response.",
    });
  }
};