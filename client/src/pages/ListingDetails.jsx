
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ListingDetails() {
  const { id } = useParams();
  const { user } = useAuth();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Enquiry form states
  const [message, setMessage] = useState("");
  const [requestedQuantity, setRequestedQuantity] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [enquiryMessage, setEnquiryMessage] = useState("");
  const [enquiryError, setEnquiryError] = useState("");

  useEffect(() => {
    const fetchListing = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const response = await fetch(
          `http://localhost:5000/api/listings/${id}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load listing.");
        }

        setListing(data);
      } catch (error) {
        console.error("Fetching listing details failed:", error);
        setErrorMessage(error.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchListing();
  }, [id]);

  // Submit buyer enquiry
  const handleEnquirySubmit = async (event) => {
    event.preventDefault();

    setIsSubmitting(true);
    setEnquiryMessage("");
    setEnquiryError("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/enquiries",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            listingId: id,
            message,
            requestedQuantity: Number(requestedQuantity),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit enquiry.");
      }

      setEnquiryMessage("Your enquiry has been submitted successfully!");
      setMessage("");
      setRequestedQuantity("");
    } catch (error) {
      console.error("Enquiry submission failed:", error);
      setEnquiryError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="text-muted mt-3">Loading listing details...</p>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger" role="alert">
          {errorMessage}
        </div>

        <Link to="/listings" className="btn btn-success">
          Back to Listings
        </Link>
      </div>
    );
  }

  if (!listing) {
    return null;
  }

  const isBuyer = user?.role === "buyer";

  return (
    <div className="container py-5">
      <Link to="/listings" className="text-decoration-none">
        ← Back to Listings
      </Link>

      <div className="row g-5 mt-2">
        <div className="col-md-6">
          <img
            src={listing.image}
            alt={listing.type}
            className="img-fluid rounded shadow-sm w-100"
            style={{ maxHeight: "450px", objectFit: "cover" }}
          />
        </div>

        <div className="col-md-6">
          <span className="badge bg-success mb-3">
            {listing.category}
          </span>

          <h1 className="fw-bold">{listing.type}</h1>

          <p className="text-muted">{listing.description}</p>

          <h3 className="text-success fw-bold my-4">
            KSh {listing.price} / {listing.unit}
          </h3>

          <p>
            <strong>Location:</strong> {listing.location}
          </p>

          <hr />

          <h5 className="fw-bold">Farmer Information</h5>

          <p>
            <strong>Name:</strong>{" "}
            {listing.farmer?.name || "Not available"}
          </p>

          <p>
            <strong>Location:</strong>{" "}
            {listing.farmer?.location || listing.location}
          </p>

          {/* Buyer enquiry form */}
          {isBuyer && (
            <>
              <hr />

              <h4 className="fw-bold mb-3">Interested in this listing?</h4>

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
                  <label htmlFor="requestedQuantity" className="form-label">
                    Requested quantity ({listing.unit})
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
                  <label htmlFor="message" className="form-label">
                    Message to farmer
                  </label>

                  <textarea
                    id="message"
                    className="form-control"
                    rows="4"
                    maxLength="1000"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Tell the farmer what you are interested in..."
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-success w-100"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Submitting..." : "Send Enquiry"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ListingDetails;
