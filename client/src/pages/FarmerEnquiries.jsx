import { useEffect, useState } from "react";
import OfferNegotiation from "../components/OfferNegotiation";

function FarmerEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [processingId, setProcessingId] = useState(null);

  // Retrieve enquiries received by the logged-in farmer.
  useEffect(() => {
    const fetchEnquiries = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const response = await fetch(
          "http://localhost:5000/api/enquiries/farmer",
          {
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to retrieve enquiries."
          );
        }

        setEnquiries(data.enquiries || []);
      } catch (error) {
        console.error("Fetching farmer enquiries failed:", error);
        setErrorMessage(error.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEnquiries();
  }, []);

  // Accept or reject a pending enquiry.
  const handleEnquiryStatus = async (enquiryId, status) => {
    try {
      setProcessingId(enquiryId);
      setActionMessage("");
      setErrorMessage("");

      const response = await fetch(
        `http://localhost:5000/api/enquiries/${enquiryId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update enquiry."
        );
      }

      // Update the enquiry in React state without reloading the page.
      setEnquiries((currentEnquiries) =>
        currentEnquiries.map((enquiry) =>
          enquiry._id === enquiryId
            ? { ...enquiry, status: data.enquiry.status }
            : enquiry
        )
      );

      setActionMessage(`Enquiry ${status} successfully.`);
    } catch (error) {
      console.error("Updating enquiry failed:", error);
      setErrorMessage(error.message);
    } finally {
      setProcessingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="text-muted mt-3">Loading incoming enquiries...</p>
      </div>
    );
  }

 const handleEnquiryUpdated = (updatedEnquiry) => {
  setEnquiries((currentEnquiries) =>
    currentEnquiries.map((enquiry) =>
      enquiry._id === updatedEnquiry._id
        ? {
            ...enquiry,
            negotiationStatus: updatedEnquiry.negotiationStatus,
            offerHistory: updatedEnquiry.offerHistory,
            agreedPrice: updatedEnquiry.agreedPrice,
          }
        : enquiry
    )
  );
};

  return (
    <div className="container py-5">
      <div className="mb-4">
        <h2 className="fw-bold">Incoming Enquiries</h2>
        <p className="text-muted">
          Review and manage requests from buyers interested in your listings.
        </p>
      </div>

      {errorMessage && (
        <div className="alert alert-danger" role="alert">
          {errorMessage}
        </div>
      )}

      {actionMessage && (
        <div className="alert alert-success" role="alert">
          {actionMessage}
        </div>
      )}

      {enquiries.length === 0 ? (
        <div className="text-center py-5 border rounded">
          <h5>No enquiries yet</h5>
          <p className="text-muted mb-0">
            Buyer enquiries about your listings will appear here.
          </p>
        </div>
      ) : (
        <div className="row g-4">
          {enquiries.map((enquiry) => (
            <div className="col-12" key={enquiry._id}>
              <div className="card border-0 shadow-sm">
                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
                    <div>
                      <h5 className="fw-bold mb-1">
                        {enquiry.listing?.type || "Listing unavailable"}
                      </h5>

                      <p className="text-muted mb-0">
                        {enquiry.listing?.category || ""}
                      </p>
                    </div>

                    <span
                      className={`badge ${
                        enquiry.status === "accepted"
                          ? "bg-success"
                          : enquiry.status === "rejected"
                          ? "bg-danger"
                          : "bg-warning text-dark"
                      }`}
                    >
                      {enquiry.status}
                    </span>
                  </div>

                  <hr />

                  <div className="row g-3">
                    <div className="col-md-6">
                      <p className="mb-2">
                        <strong>Buyer:</strong>{" "}
                        {enquiry.buyer?.name || "Unknown buyer"}
                      </p>

                      <p className="mb-2">
                        <strong>Buyer location:</strong>{" "}
                        {enquiry.buyer?.location || "Not provided"}
                      </p>

                      <p className="mb-2">
                        <strong>Requested quantity:</strong>{" "}
                        {enquiry.requestedQuantity}{" "}
                        {enquiry.listing?.unit || ""}
                      </p>
                    </div>

                    <div className="col-md-6">
                      <p className="mb-2">
                        <strong>Listing price:</strong>{" "}
                        {enquiry.listing
                          ? `KSh ${enquiry.listing.price} / ${enquiry.listing.unit}`
                          : "Unavailable"}
                      </p>

                      <p className="mb-2">
                        <strong>Listing location:</strong>{" "}
                        {enquiry.listing?.location || "Not available"}
                      </p>

                      <p className="mb-2">
                        <strong>Submitted:</strong>{" "}
                        {new Date(enquiry.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="bg-light rounded p-3 my-3">
                    <strong>Buyer's message</strong>
                    <p className="mb-0 mt-2">{enquiry.message}</p>
                  </div>

                  {enquiry.status === "pending" && (
                    <div className="d-flex gap-2 flex-wrap">
                      <button
                        type="button"
                        className="btn btn-success"
                        disabled={processingId === enquiry._id}
                        onClick={() =>
                          handleEnquiryStatus(enquiry._id, "accepted")
                        }
                      >
                        {processingId === enquiry._id
                          ? "Processing..."
                          : "Accept Enquiry"}
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        disabled={processingId === enquiry._id}
                        onClick={() =>
                          handleEnquiryStatus(enquiry._id, "rejected")
                        }
                      >
                        Reject Enquiry
                      </button>
                    </div>
                  )}

                   <OfferNegotiation 
                        enquiry={enquiry}
                        role="farmer"
                        onEnquiryUpdated={handleEnquiryUpdated}
                        />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default FarmerEnquiries;
