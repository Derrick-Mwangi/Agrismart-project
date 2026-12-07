
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./ListingDetails.css";

const API_BASE_URL = "http://localhost:5000";

function ListingDetails() {
  const { id } = useParams();
  const { user } = useAuth();

  // Listing states
  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [imageError, setImageError] = useState(false);

  // Enquiry form states
  const [message, setMessage] = useState("");
  const [requestedQuantity, setRequestedQuantity] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [enquiryMessage, setEnquiryMessage] = useState("");
  const [enquiryError, setEnquiryError] = useState("");

  // Fetch listing details
  useEffect(() => {
    const controller = new AbortController();

    const fetchListing = async () => {
      setIsLoading(true);
      setErrorMessage("");
      setListing(null);
      setImageError(false);

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/listings/${id}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load listing.");
        }

        setListing(data);
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error("Fetching listing details failed:", error);
        setErrorMessage(
          error.message || "Something went wrong while loading this listing."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    fetchListing();

    return () => controller.abort();
  }, [id, retryCount]);

  // Submit buyer enquiry
  const handleEnquirySubmit = async (event) => {
    event.preventDefault();

    const quantity = Number(requestedQuantity);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setEnquiryError("Please enter a valid quantity greater than zero.");
      return;
    }

    if (!message.trim()) {
      setEnquiryError("Please enter a message for the farmer.");
      return;
    }

    setIsSubmitting(true);
    setEnquiryMessage("");
    setEnquiryError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/enquiries`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            listingId: id,
            message: message.trim(),
            requestedQuantity: quantity,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit enquiry.");
      }

      setEnquiryMessage(
        "Your enquiry has been submitted successfully! The farmer can now review your request."
      );

      setMessage("");
      setRequestedQuantity("");
    } catch (error) {
      console.error("Enquiry submission failed:", error);
      setEnquiryError(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <main className="container py-5">
        <div className="listing-state">
          <div
            className="spinner-border text-success"
            role="status"
            aria-label="Loading listing"
          />
          <p>Loading listing details...</p>
        </div>
      </main>
    );
  }

  // Error state
  if (errorMessage) {
    return (
      <main className="container py-5">
        <div className="listing-state">
          <div className="listing-error-icon" aria-hidden="true">
            !
          </div>

          <h1 className="h4">Unable to load listing</h1>
          <p className="text-muted">{errorMessage}</p>

          <div className="listing-state-actions">
            <button
              type="button"
              className="listing-primary-button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Try again
            </button>

            <Link to="/listings" className="listing-secondary-button">
              Back to listings
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!listing) {
    return (
      <main className="container py-5">
        <div className="listing-state">
          <h1 className="h4">Listing not found</h1>
          <p className="text-muted">
            This listing may no longer be available.
          </p>
          <Link to="/listings" className="listing-primary-button">
            Browse listings
          </Link>
        </div>
      </main>
    );
  }

  // Prepare listing information
  const price = Number(listing.price);

  const formattedPrice =
    listing.price !== null &&
    listing.price !== undefined &&
    listing.price !== "" &&
    Number.isFinite(price)
      ? price.toLocaleString("en-KE")
      : "Price unavailable";

  const listingTitle = listing.type || "Agricultural waste listing";
  const listingUnit = listing.unit || "unit";
  const listingCategory = listing.category || "Other";
  const listingLocation = listing.location || "Location not provided";

  const farmerName = listing.farmer?.name || "Farmer information unavailable";
  const farmerLocation =
    listing.farmer?.location || listingLocation;

  const isBuyer = user?.role === "buyer";

  return (
    <main className="listing-details-page">
      <div className="container py-4 py-lg-5">

        {/* Back navigation */}
        <Link to="/listings" className="listing-back-link">
          <span aria-hidden="true">←</span> Back to marketplace
        </Link>

        <div className="row g-4 g-lg-5 mt-2">

          {/* Listing image */}
          <div className="col-lg-6">
            <div className="listing-details-image-wrapper">
              {listing.image && !imageError ? (
                <img
                  src={listing.image}
                  alt={listingTitle}
                  className="listing-details-image"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="listing-details-image-placeholder">
                  <span aria-hidden="true">🌱</span>
                  <p>Image unavailable</p>
                </div>
              )}

              <span className="listing-image-label">
                Agricultural by-product
              </span>
            </div>
          </div>

          {/* Listing information */}
          <div className="col-lg-6">
            <div className="listing-details-content">

              <span className="listing-details-category">
                {listingCategory}
              </span>

              <h1 className="listing-details-title">
                {listingTitle}
              </h1>

              <p className="listing-details-description">
                {listing.description || "No description provided."}
              </p>

              {/* Price */}
              <div className="listing-details-price-panel">
                <span className="listing-details-price-label">
                  Listed price
                </span>

                <div className="listing-details-price">
                  {formattedPrice !== "Price unavailable" && "KSh "}
                  {formattedPrice}

                  {formattedPrice !== "Price unavailable" && (
                    <span> / {listingUnit}</span>
                  )}
                </div>
              </div>

              {/* Listing information */}
              <div className="listing-details-info">
                <div className="listing-info-item">
                  <span className="listing-info-icon" aria-hidden="true">
                    📍
                  </span>
                  <div>
                    <small>Available location</small>
                    <p>{listingLocation}</p>
                  </div>
                </div>

                <div className="listing-info-item">
                  <span className="listing-info-icon" aria-hidden="true">
                    📦
                  </span>
                  <div>
                    <small>Measurement unit</small>
                    <p>{listingUnit}</p>
                  </div>
                </div>
              </div>

              {/* Farmer information */}
              <section className="listing-farmer-panel">
                <div className="listing-farmer-avatar" aria-hidden="true">
                  {listing.farmer?.name
                    ? listing.farmer.name.charAt(0).toUpperCase()
                    : "F"}
                </div>

                <div>
                  <small>Listed by</small>
                  <h2>{farmerName}</h2>
                  <p>{farmerLocation}</p>
                </div>
              </section>

              {/* Buyer enquiry form */}
              {isBuyer && (
                <section className="listing-enquiry-panel">
                  <div className="listing-enquiry-heading">
                    <span>INTERESTED IN THIS PRODUCT?</span>
                    <h2>Send an enquiry</h2>
                    <p>
                      Let the farmer know what you need. You can discuss
                      pricing and other details after they respond.
                    </p>
                  </div>

                  {enquiryMessage && (
                    <div className="alert alert-success" role="alert">
                      {enquiryMessage}
                    </div>
                  )}

                  {enquiryError && (
                    <div className="alert alert-danger" role="alert">
                      {enquiryError}
                    </div>
                  )}

                  <form onSubmit={handleEnquirySubmit}>
                    <div className="mb-3">
                      <label
                        htmlFor="requestedQuantity"
                        className="form-label"
                      >
                        Requested quantity ({listingUnit})
                      </label>

                      <input
                        id="requestedQuantity"
                        type="number"
                        className="form-control"
                        min="0.01"
                        step="any"
                        value={requestedQuantity}
                        onChange={(event) =>
                          setRequestedQuantity(event.target.value)
                        }
                        placeholder="Enter the quantity you need"
                        required
                      />
                    </div>

                    <div className="mb-3">
                      <div className="d-flex justify-content-between">
                        <label htmlFor="message" className="form-label">
                          Message to farmer
                        </label>

                        <small className="text-muted">
                          {message.length}/1000
                        </small>
                      </div>

                      <textarea
                        id="message"
                        className="form-control"
                        rows="4"
                        maxLength="1000"
                        value={message}
                        onChange={(event) =>
                          setMessage(event.target.value)
                        }
                        placeholder="Tell the farmer what you are interested in..."
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="listing-enquiry-button"
                      disabled={isSubmitting}
                    >
                      {isSubmitting
                        ? "Submitting enquiry..."
                        : "Send Enquiry →"}
                    </button>
                  </form>
                </section>
              )}

              {user?.role === "farmer" && (
                <div className="listing-role-notice">
                  You are viewing this listing as a farmer.
                </div>
              )}

              {user?.role === "driver" && (
                <div className="listing-role-notice">
                  You are viewing this listing as a transport provider.
                </div>
              )}

              {!user && (
                <div className="listing-role-notice">
                  <p>Interested in this listing?</p>
                  <Link to="/login">Sign in as a buyer to send an enquiry.</Link>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default ListingDetails;
