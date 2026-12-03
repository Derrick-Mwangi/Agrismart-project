import mongoose from "mongoose";

const enquirySchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WasteListing",
      required: true,
    },

    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    requestedQuantity: {
      type: Number,
      required: true,
      min: 0.01,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "closed"],
      default: "pending",
    },

    negotiationStatus: {
      type: String,
      enum: [
        "not_started",
        "awaiting_farmer",
        "awaiting_buyer",
        "agreed",
        "declined",
      ],
      default: "not_started",
    },

    offerHistory: [
      {
        offeredBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        pricePerUnit: {
          type: Number ,
          required: true,
          min:0.01,
        },
        message: {
          type: String,
          trim: true,
          maxlength: 500,
        },
        response: {
          type: String,
          enum: ["pending", "accepted", "rejected", "countered"],
          default: "pending",
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    agreedPrice: {
      type: Number,
      min: 0,
      default: null,
    },
  },
  { timestamps: true }
);



const Enquiry = mongoose.model("Enquiry", enquirySchema);

export default Enquiry;
