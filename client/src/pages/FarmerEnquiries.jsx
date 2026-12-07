
import { useEffect, useMemo, useState } from "react";
import OfferNegotiation from "../components/OfferNegotiation";
import "./FarmerEnquiries.css";

const API_BASE_URL = "http://localhost:5000";

const statusOptions = [
  { value: "all", label: "All enquiries" },
  { value: "pending", label: "Pending" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
];

function formatPrice(value) {
  if (value === null || value === undefined || value === "") {
    return "Price unavailable";
  }

  const price = Number(value);

  return Number.isFinite(price)
    ? `KSh ${price.toLocaleString("en-KE")}`
    : "Price unavailable";
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function FarmerEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [retryCount, setRetryCount] = useState(0);

  // Fetch incoming enquiries.
  useEffect(() => {
    const controller = new AbortController();

    const fetchEnquiries = async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/enquiries/farmer`,
          {
            credentials: "include",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to retrieve enquiries."
          );
        }

        setEnquiries(
          Array.isArray(data.enquiries) ? data.enquiries : []
        );
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error("Fetching farmer enquiries failed:", error);
        setErrorMessage(
          error.message || "Unable to load your enquiries."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    fetchEnquiries();

    return () => controller.abort();
  }, [retryCount]);

  // Calculate enquiry statistics.
  const statistics = useMemo(() => {
    return {
      total: enquiries.length,
      pending: enquiries.filter(
        (enquiry) => enquiry.status === "pending"
      ).length,
      accepted: enquiries.filter(
        (enquiry) => enquiry.status === "accepted"
      ).length,
      rejected: enquiries.filter(
        (enquiry) => enquiry.status === "rejected"
      ).length,
    };
  }, [enquiries]);

  // Search and filter enquiries.
  const filteredEnquiries = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return enquiries.filter((enquiry) => {
      const buyerName = String(enquiry.buyer?.name || "").toLowerCase();
      const listingName = String(enquiry.listing?.type || "").toLowerCase();
      const listingCategory = String(
        enquiry.listing?.category || ""
      ).toLowerCase();

      const matchesSearch =
        buyerName.includes(search) ||
        listingName.includes(search) ||
        listingCategory.includes(search);

      const matchesStatus =
        selectedStatus === "all" ||
        enquiry.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [enquiries, searchTerm, selectedStatus]);

  // Accept or reject an enquiry.
  const handleEnquiryStatus = async (enquiryId, status) => {
    try {
      setProcessingId(enquiryId);
      setActionMessage("");
      setErrorMessage("");

      const response = await fetch(
        `${API_BASE_URL}/api/enquiries/${enquiryId}/status`,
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

      setEnquiries((currentEnquiries) =>
        currentEnquiries.map((enquiry) =>
          enquiry._id === enquiryId
            ? {
                ...enquiry,
                status: data.enquiry?.status || status,
              }
            : enquiry
        )
      );

      setActionMessage(
        `Enquiry ${status} successfully.`
      );
    } catch (error) {
      console.error("Updating enquiry failed:", error);
      setErrorMessage(
        error.message || "Unable to update this enquiry."
      );
    } finally {
      setProcessingId(null);
    }
  };

  // Update an enquiry after price negotiation.
  const handleEnquiryUpdated = (updatedEnquiry) => {
    setEnquiries((currentEnquiries) =>
      currentEnquiries.map((enquiry) =>
        enquiry._id === updatedEnquiry._id
          ? {
              ...enquiry,
              ...updatedEnquiry,
            }
          : enquiry
      )
    );
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedStatus("all");
  };

  if (isLoading) {
    return (
      <main className="container py-5">
        <div className="farmer-enquiry-state">
          <div className="spinner-border text-success" role="status" />
          <p>Loading incoming enquiries...</p>
        </div>
      </main>
    );
  }

  if (errorMessage && enquiries.length === 0) {
    return (
      <main className="container py-5">
        <div className="farmer-enquiry-state">
          <h2>Unable to load enquiries</h2>
          <p>{errorMessage}</p>
          <button
            type="button"
            className="farmer-enquiry-primary-button"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="farmer-enquiries-page">
      <div className="container py-5">

        {/* Page heading */}
        <header className="farmer-enquiries-header">
          <div>
            <span className="farmer-enquiries-eyebrow">
              FARMER DASHBOARD
            </span>
            <h1>Incoming Enquiries</h1>
            <p>
              Review buyer requests, respond to enquiries and negotiate
              prices for your agricultural products.
            </p>
          </div>
        </header>

        {/* Feedback messages */}
        {errorMessage && (
          <div className="alert alert-danger" role="alert">
            {errorMessage}
          </div>
        )}

        {actionMessage && (
          <div className="alert alert-success" role="status">
            {actionMessage}
          </div>
        )}

        {/* Statistics */}
        <section className="farmer-enquiry-stats">
          <div className="farmer-stat-card">
            <span>Total enquiries</span>
            <strong>{statistics.total}</strong>
          </div>

          <div className="farmer-stat-card pending">
            <span>Pending</span>
            <strong>{statistics.pending}</strong>
          </div>

          <div className="farmer-stat-card accepted">
            <span>Accepted</span>
            <strong>{statistics.accepted}</strong>
          </div>

          <div className="farmer-stat-card rejected">
            <span>Rejected</span>
            <strong>{statistics.rejected}</strong>
          </div>
        </section>

        {/* Search and filters */}
        <section className="farmer-enquiry-filters">
          <div className="farmer-enquiry-search">
            <label htmlFor="enquiry-search">Search enquiries</label>
            <input
              id="enquiry-search"
              type="search"
              className="form-control"
              placeholder="Search by buyer or listing..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="farmer-enquiry-status-filter">
            <label htmlFor="enquiry-status">Filter by status</label>
            <select
              id="enquiry-status"
              className="form-select"
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value)}
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="farmer-enquiry-clear-button"
            onClick={clearFilters}
            disabled={!searchTerm && selectedStatus === "all"}
          >
            Clear filters
          </button>
        </section>

        {/* Enquiry results */}
        <div className="farmer-enquiry-results-heading">
          <h2>Buyer requests</h2>
          <span>
            Showing {filteredEnquiries.length} of {enquiries.length}
          </span>
        </div>

        {filteredEnquiries.length === 0 ? (
          <div className="farmer-enquiry-empty">
            <div aria-hidden="true">📩</div>
            <h3>
              {enquiries.length === 0
                ? "No enquiries yet"
                : "No matching enquiries"}
            </h3>
            <p>
              {enquiries.length === 0
                ? "Buyer requests about your listings will appear here."
                : "Try changing your search or status filter."}
            </p>

            {enquiries.length > 0 && (
              <button
                type="button"
                className="farmer-enquiry-primary-button"
                onClick={clearFilters}
              >
                View all enquiries
              </button>
            )}
          </div>
        ) : (
          <div className="farmer-enquiry-list">
            {filteredEnquiries.map((enquiry) => {
              const isProcessing = processingId === enquiry._id;

              return (
                <article
                  className="farmer-enquiry-card"
                  key={enquiry._id}
                >
                  {/* Card heading */}
                  <div className="farmer-enquiry-card-header">
                    <div>
                      <span className="farmer-enquiry-category">
                        {enquiry.listing?.category || "Agricultural product"}
                      </span>

                      <h3>
                        {enquiry.listing?.type || "Listing unavailable"}
                      </h3>

                      <p>
                        Submitted {formatDate(enquiry.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`farmer-enquiry-status ${enquiry.status}`}
                    >
                      {enquiry.status}
                    </span>
                  </div>

                  {/* Buyer and listing details */}
                  <div className="farmer-enquiry-details">
                    <div>
                      <span>Buyer</span>
                      <strong>
                        {enquiry.buyer?.name || "Unknown buyer"}
                      </strong>
                    </div>

                    <div>
                      <span>Buyer location</span>
                      <strong>
                        {enquiry.buyer?.location || "Not provided"}
                      </strong>
                    </div>

                    <div>
                      <span>Requested quantity</span>
                      <strong>
                        {enquiry.requestedQuantity ?? "Not specified"}{" "}
                        {enquiry.listing?.unit || ""}
                      </strong>
                    </div>

                    <div>
                      <span>Listing price</span>
                      <strong>
                        {formatPrice(enquiry.listing?.price)}
                        {enquiry.listing?.unit
                          ? ` / ${enquiry.listing.unit}`
                          : ""}
                      </strong>
                    </div>

                    <div>
                      <span>Listing location</span>
                      <strong>
                        {enquiry.listing?.location || "Not available"}
                      </strong>
                    </div>
                  </div>

                  {/* Buyer message */}
                  <div className="farmer-enquiry-message">
                    <strong>Buyer's message</strong>
                    <p>
                      {enquiry.message || "No message provided."}
                    </p>
                  </div>

                  {/* Enquiry status actions */}
                  {enquiry.status === "pending" && (
                    <div className="farmer-enquiry-actions">
                      <button
                        type="button"
                        className="farmer-enquiry-accept-button"
                        disabled={isProcessing}
                        onClick={() =>
                          handleEnquiryStatus(enquiry._id, "accepted")
                        }
                      >
                        {isProcessing ? "Processing..." : "Accept enquiry"}
                      </button>

                      <button
                        type="button"
                        className="farmer-enquiry-reject-button"
                        disabled={isProcessing}
                        onClick={() =>
                          handleEnquiryStatus(enquiry._id, "rejected")
                        }
                      >
                        Reject enquiry
                      </button>
                    </div>
                  )}

                  {/* Price negotiation */}
                  <div className="farmer-enquiry-negotiation">
                    <OfferNegotiation
                      enquiry={enquiry}
                      role="farmer"
                      onEnquiryUpdated={handleEnquiryUpdated}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default FarmerEnquiries;
