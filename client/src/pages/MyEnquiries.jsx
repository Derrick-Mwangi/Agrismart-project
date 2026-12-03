
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import OfferNegotiation from "../components/OfferNegotiation";

function MyEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const fetchEnquiries = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const response = await fetch(
          "http://localhost:5000/api/enquiries/buyer",
          {
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to retrieve your enquiries."
          );
        }

        setEnquiries(data.enquiries || []);
      } catch (error) {
        console.error("Fetching buyer enquiries failed:", error);
        setErrorMessage(error.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEnquiries();
  }, []);

  const getStatusClass = (status) => {
    switch (status) {
      case "accepted":
        return "bg-success";
      case "rejected":
        return "bg-danger";
      case "closed":
        return "bg-secondary";
      default:
        return "bg-warning text-dark";
    }
  };

  if (isLoading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="text-muted mt-3">Loading your enquiries...</p>
      </div>
    );
  }


  const handleEnquiryUpdated = (updatedEnquiry) => {
    setEnquiries((currentEnquiries) =>
      currentEnquiries.map((enquiry)=>
        enquiry._id === updatedEnquiry._id ? {...enquiry, ...updatedEnquiry}
      : enquiry
     )
    );
  };

  return (
    <div className="container py-5">
      <div className="mb-4">
        <h2 className="fw-bold">My Enquiries</h2>
        <p className="text-muted">
          Track the enquiries you have submitted to farmers.
        </p>
      </div>

      {errorMessage && (
        <div className="alert alert-danger" role="alert">
          {errorMessage}
        </div>
      )}

      {!errorMessage && enquiries.length === 0 ? (
        <div className="text-center py-5 border rounded">
          <h5>You haven't submitted any enquiries yet.</h5>
          <p className="text-muted">
            Explore available agricultural waste and contact farmers.
          </p>

          <Link to="/listings" className="btn btn-success">
            Browse Listings
          </Link>
        </div>
      ) : (
        <div className="row g-4">
          {enquiries.map((enquiry) => (
            <div className="col-12" key={enquiry._id}>
              <div className="card border-0 shadow-sm">
                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                    <div>
                      <h5 className="fw-bold mb-1">
                        {enquiry.listing?.type || "Listing unavailable"}
                      </h5>

                      <p className="text-muted mb-0">
                        {enquiry.listing?.category || ""}
                      </p>
                    </div>

                    <span
                      className={`badge ${getStatusClass(enquiry.status)}`}
                    >
                      {enquiry.status}
                    </span>
                  </div>

                  <hr />

                  <div className="row g-3">
                    <div className="col-md-6">
                      <p className="mb-2">
                        <strong>Farmer:</strong>{" "}
                        {enquiry.farmer?.name || "Unknown farmer"}
                      </p>

                      <p className="mb-2">
                        <strong>Farmer location:</strong>{" "}
                        {enquiry.farmer?.location || "Not provided"}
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

                  <div className="bg-light rounded p-3 mt-3">
                    <strong>Your message</strong>
                    <p className="mb-0 mt-2">{enquiry.message}</p>
                  </div>

                  {enquiry.listing?._id && (
                    <Link
                      to={`/listings/${enquiry.listing._id}`}
                      className="btn btn-outline-success mt-3"
                    >
                      View Listing
                    </Link>
                  )}

                  {enquiry.status === "pending" && (
                    <p className="text-muted small mt-3 mb-0">
                      Waiting for the farmer to respond.
                    </p>
                  )}

                  {enquiry.status === "accepted" && (
                    <p className="text-success small mt-3 mb-0">
                      The farmer has accepted your enquiry. You can proceed
                      to discuss the purchase.
                    </p>
                  )}

                  {enquiry.status === "rejected" && (
                    <p className="text-danger small mt-3 mb-0">
                      The farmer has rejected this enquiry.
                    </p>
                  )}

                  <OfferNegotiation
                    enquiry={enquiry}
                    role="buyer"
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

export default MyEnquiries;
