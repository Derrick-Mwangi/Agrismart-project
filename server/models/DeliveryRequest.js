import mongoose from "mongoose";

const deliveryRequestSchema = new mongoose.Schema(
    {
        enquiry: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Enquiry",
            required: true,
            unique: true,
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

        driver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        pickupLocation: {
            type: String,
            required: true,
            trim: true,
        },

        destination: {
            type: String,
            required: true,
            trim: true,
        },

        quantity: {
            type: Number,
            required: true,
            min: 0.01,
        },

        transportPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        status: {
            type: String,
            enum: [
                "pending",
                "accepted",
                "picked_up",
                "in_transit",
                "delivered",
                "cancelled",
            ],
            default: "pending",
        },
    },
    { timestamps: true}
);

const DeliveryRequest = mongoose.model(
    "DeliveryRequest",
     deliveryRequestSchema
);

export default DeliveryRequest;