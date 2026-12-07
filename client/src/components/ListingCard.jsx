
import { useState } from "react";
import { Link } from "react-router-dom";
import "./ListingCard.css";

function ListingCard({ listing }) {
  const [imageError, setImageError] = useState(false);

  // Check whether the listing has a usable image.
  const imageUrl = listing.image;

  // Safely format the listing price.
  const price = Number(listing.price);

  const formattedPrice = Number.isFinite(price)
    ? price.toLocaleString("en-KE")
    : "Price unavailable";

  return (
    <div className="col-12 col-sm-6 col-lg-4 d-flex">
      <article className="listing-card">

        {/* Listing image */}
        <div className="listing-image-wrapper">
          {imageUrl && !imageError ? (
            <img
              src={imageUrl}
              alt={listing.type || "Agricultural waste"}
              className="listing-image"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="listing-image-placeholder">
              <span aria-hidden="true">🌱</span>
              <small>Image unavailable</small>
            </div>
          )}

          {/* Category badge */}
          <span className="listing-category">
            {listing.category || "Other"}
          </span>
        </div>

        {/* Listing information */}
        <div className="listing-card-body">
          <h2 className="listing-title">
            {listing.type || "Unnamed listing"}
          </h2>

          <p className="listing-description">
            {listing.description || "No description provided."}
          </p>

          {/* Price */}
          <div className="listing-price">
            {formattedPrice !== "Price unavailable" && "KSh "}
            {formattedPrice}

            {formattedPrice !== "Price unavailable" && (
              <span> / {listing.unit || "unit"}</span>
            )}
          </div>

          {/* Location */}
          <p className="listing-location">
            <span aria-hidden="true">📍</span>{" "}
            {listing.location || "Location not provided"}
          </p>

          {/* Farmer information */}
          <p className="listing-seller">
            Seller: {listing.farmer?.name || "Seller details unavailable"}
          </p>

          {/* Listing details link */}
          <Link
            to={`/listings/${listing._id}`}
            className="listing-view-button"
          >
            View Listing <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    </div>
  );
}

export default ListingCard;
