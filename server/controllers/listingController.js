
import mongoose from "mongoose";
import WasteListing from "../models/WasteListing.js";
import uploadToCloudinary from "../utils/uploadToCloudinary.js";

// GET /api/listings
// Retrieve all available waste listings.
export async function getAllListings(req, res) {
  try {
    const listings = await WasteListing.find()
      .populate("farmer", "name location");

    return res.status(200).json(listings);
  } catch (error) {
    console.error("Error fetching listings:", error.message);

    return res.status(500).json({
      message: "Failed to fetch waste listings.",
    });
  }
}

// GET /api/listings/mine
// Retrieve listings belonging to the logged-in farmer.
export async function getMyListings(req, res) {
  try {
    if (req.user.role !== "farmer") {
      return res.status(403).json({
        message: "Only farmers can access their listings.",
      });
    }

    const listings = await WasteListing.find({
      farmer: req.user.userId,
    });

    return res.status(200).json({ listings });
  } catch (error) {
    console.error("Error fetching farmer listings:", error.message);

    return res.status(500).json({
      message: "Failed to fetch your listings.",
    });
  }
}

// GET /api/listings/:id
// Retrieve one listing using its MongoDB ID.
export async function getListingById(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid listing ID.",
      });
    }

    const listing = await WasteListing.findById(id)
      .populate("farmer", "name location");

    if (!listing) {
      return res.status(404).json({
        message: "Waste listing not found.",
      });
    }

    return res.status(200).json(listing);
  } catch (error) {
    console.error("Error fetching individual listing:", error.message);

    return res.status(500).json({
      message: "Failed to fetch waste listing.",
    });
  }
}

// POST /api/listings
// Create a new listing for the authenticated farmer
export async function createListing(req,res) {
    try {
        const { type , category, description, price , unit, location} = req.body;

        // Validate required fieldsa
        if( 
            !type?.trim() ||
            !category?.trim() || 
            !description?.trim() ||
            price === undefined || 
            String(price).trim() === "" || 
            !unit?.trim() ||
            !location?.trim()
        ) {
            return res.status(400).json({
                message: "Please provide all required listing fields.",
            });
        }

        const numericPrice = Number(price);

        if (!Number.isFinite(numericPrice) || numericPrice < 0) {
            return res.status(400).json({
                message: "Price must be a valid non-negative number.",
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Please select an image for your listings.",
            });
        }

        // Upload the image to Cloudinary
        const imageResult = await uploadToCloudinary(req.file.buffer);

        // Create the listing and associate it with its farmer
        const listing = await WasteListing.create({
            type: type.trim(),
            category: category.trim(),
            description: description.trim(),
            price: numericPrice,
            unit: unit.trim(),
            location: location.trim(),
            image: imageResult.secure_url,
            farmer: req.user.userId,
        });

        return res.status(201).json({
            message: "Waste listing created successfully",
            listing,
        });
    } catch (error) {
        console.error("Error creating listing:", error.message);
    
        return res.status(500).json({
            message: "failed to create waste listing.",
        });
    }
}

// PUT /api/listings/:id
// Update a listing owned by the authenticated farmer
export async function updateListing(req,res) {
    try {
        const {id } = req.params;

        if(!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid listing ID. "
            });
        }

        const listing = await WasteListing.findById(id);

        if(!listing) {
            return res.status(404).json({
                message: "Waste listing not found.",
            });
        }

        // Verify that the logged-in farmer owns this listing.
        if( 
            req.user.role !== "farmer" ||
            listing.farmer.toString() !== req.user.userId
        ) {
            return res.status(403).json({
                message: "You are not authorized to edit this listing.",
            });
        }

        const allowedFields = [
            "type",
            "category",
            "description",
            "price",
            "unit",
            "location",
        ];

        const fieldsToUpdate = allowedFields.filter(
            (field) => req.body[field] !== undefined
        );

        if (fieldsToUpdate.length === 0) {
            return res.status(400).json({
                message: "Please provide at least one listing field to update.",
            });
        }

        for (const field of fieldsToUpdate) {
            const value = req.body[field];

            if (field === "price") {
                 const numericPrice = Number(value);

                 if(
                    (typeof value !== "number" && typeof value !== "string" ) ||
                    (typeof value === "string" && !value.trim()) || 
                    !Number.isFinite(numericPrice) ||
                    numericPrice < 0
                 ) {
                    return res.status(400).json({
                        message: "Price must be a valid non-negative number.",
                    });
                 }

                 listing.price = numericPrice;
            } else {
                if (typeof value !== "string" || !value.trim()) {
                    return res.status(400).json({
                        message: `${field} must be a non-empty string.`,
                    });
                }

                listing[field] = value.trim();
            }
        }

        await listing.save();

        return res.status(200).json({
            message: "Waste listing updated successfully.",
            listing,
        });
    } catch (error) {
        console.error("Error updating listing:", error.message);

        return res.status(500).json({
            message:"Failed to update waste listing.",
        });
    }
}

// DELETE /api/listings/:id
// Delete a listing owned by the authenticated farmer
export async function deleteListing(req,res) {
    try {
         const { id } = req.params;

         if(!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message:"Invalid listing ID.",
            });
         }

         const listing = await WasteListing.findById(id);

         if(!listing) {
            return res.status(404).json({
                message: "Waste listing not found.",
            });
         }

         // Verify that the logged-in farmer owns this listing.
         if(
            req.user.role !== "farmer" || 
            listing.farmer.toString() !== req.user.userId
         ) {
             return res.status(403).json({
                message: "You are not authorized to delete this listing.",
             });
         }

         await WasteListing.findByIdAndDelete(id);

         return res.status(200).json({
            message: "Waste listing deleted successfully.",
         });
    } catch (error) {
        console.error("Error deleting listing:" , error.message);

        return res.status(500).json({
            message: "Failed to delete waste listing.",
        });
    }
}