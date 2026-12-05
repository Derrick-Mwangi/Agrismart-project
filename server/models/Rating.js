import mongoose from "mongoose";

const ratingSchema = new mongoose.Schema(
    {
        delivery: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DeliveryRequest",
            required: true,
        },

        reviewer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        reviewee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        score: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },

        comment: {
            type: String,
            trim: true,
            maxlength: 500,
            default: "",
        },
    },
    {timestamps: true}
);

// A user can review a particular person only once per delivery
ratingSchema.index(
    {delivery: 1, reviewer: 1, reviewee: 1},
    {unique: true}
);

const Rating = mongoose.model("Rating", ratingSchema);

export default Rating;