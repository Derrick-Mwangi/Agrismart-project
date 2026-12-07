
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import RatingDisplay from "../components/RatingDisplay";
import DeliveryProgress from "../components/DeliveryProgress";
import "./GetTransport.css";

const API_URL = "http://localhost:5000/api/deliveries";
const ENQUIRY_API_URL = "http://localhost:5000/api/enquiries";
const RATING_API_URL = "http://localhost:5000/api/ratings";

const nextStatus = {
  accepted: "picked_up",
  picked_up: "in_transit",
  in_transit: "delivered",
};

const formatStatus = (status) =>
  status.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );

function GetTransport() {
  const { user, isAuthLoading } = useAuth();
  const role = user?.role;

  const [deliveries, setDeliveries] = useState([]);
  const [availableDeliveries, setAvailableDeliveries] = useState([]);

  // Buyer enquiry and delivery request form state.
  const [buyerEnquiries, setBuyerEnquiries] = useState([]);
  const [isLoadingEnquiries, setIsLoadingEnquiries] = useState(false);

  const [deliveryForm, setDeliveryForm] = useState({
    enquiryId: "",
    pickupLocation: "",
    destination: "",
    transportPrice: "",
  });

  const [isSubmittingDelivery, setIsSubmittingDelivery] = useState(false);
  const [deliveryMessage, setDeliveryMessage] = useState({
    type: "",
    text: "",
  });

  // General page state.
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [activeRequest, setActiveRequest] = useState(null);

  // Delivery search, filtering and sorting state.
  const [deliverySearch, setDeliverySearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateSort, setDateSort] = useState("newest");

  // Rating state.
  const [ratingScores, setRatingScores] = useState({});
  const [ratingComments, setRatingComments] = useState({});
  const [ratingMessages, setRatingMessages] = useState({});

  // Fetch deliveries according to the logged-in user's role.
  const fetchDeliveries = useCallback(async () => {
    if (!role) {
      return {
        deliveries: [],
        availableDeliveries: [],
      };
    }

    const endpoint =
      role === "buyer"
        ? `${API_URL}/buyer`
        : role === "farmer"
          ? `${API_URL}/farmer`
          : `${API_URL}/my-deliveries`;

    const response = await fetch(endpoint, {
      method: "GET",
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not load deliveries.");
    }

    let loadedAvailableDeliveries = [];

    // Only drivers need to see available deliveries.
    if (role === "driver") {
      const availableResponse = await fetch(`${API_URL}/available`, {
        method: "GET",
        credentials: "include",
      });

      const availableData = await availableResponse.json();

      if (!availableResponse.ok) {
        throw new Error(
          availableData.message || "Could not load available deliveries."
        );
      }

      loadedAvailableDeliveries = availableData.deliveries || [];
    }

    return {
      deliveries: data.deliveries || [],
      availableDeliveries: loadedAvailableDeliveries,
    };
  }, [role]);

  // Fetch enquiries belonging to the logged-in buyer.
  const fetchBuyerEnquiries = useCallback(async () => {
    if (role !== "buyer") {
      return [];
    }

    const response = await fetch(`${ENQUIRY_API_URL}/buyer`, {
      method: "GET",
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not load your enquiries.");
    }

    return data.enquiries || [];
  }, [role]);

  // Load deliveries and buyer enquiries when the page opens.
  useEffect(() => {
    if (isAuthLoading || !role) {
      return;
    }

    let isCurrent = true;

    const loadTransportData = async () => {
      try {
        const loaded = await fetchDeliveries();

        if (!isCurrent) return;

        setDeliveries(loaded.deliveries);
        setAvailableDeliveries(loaded.availableDeliveries);

        if (role === "buyer") {
          setIsLoadingEnquiries(true);

          const enquiries = await fetchBuyerEnquiries();

          if (!isCurrent) return;

          setBuyerEnquiries(enquiries);
        }
      } catch (err) {
        if (isCurrent) {
          setError(err.message);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
          setIsLoadingEnquiries(false);
        }
      }
    };

    loadTransportData();

    return () => {
      isCurrent = false;
    };
  }, [
    isAuthLoading,
    role,
    fetchDeliveries,
    fetchBuyerEnquiries,
  ]);

  // Handle changes in the delivery request form.
  const handleDeliveryFormChange = (event) => {
    const { name, value } = event.target;

    setDeliveryForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Submit a new delivery request as a buyer.
  const handleCreateDelivery = async (event) => {
    event.preventDefault();

    setDeliveryMessage({
      type: "",
      text: "",
    });

    const {
      enquiryId,
      pickupLocation,
      destination,
      transportPrice,
    } = deliveryForm;

    if (
      !enquiryId ||
      !pickupLocation.trim() ||
      !destination.trim()
    ) {
      setDeliveryMessage({
        type: "danger",
        text: "Please complete all delivery details.",
      });

      return;
    }

    const selectedEnquiry = buyerEnquiries.find(
      (enquiry) => enquiry._id === enquiryId
    );

    const alreadyHasDelivery = deliveries.some(
      (delivery) =>
        String(delivery.enquiry?._id || delivery.enquiry) ===
        String(enquiryId)
    );

    if (
      !selectedEnquiry ||
      selectedEnquiry.status !== "accepted" ||
      selectedEnquiry.negotiationStatus !== "agreed" ||
      alreadyHasDelivery
    ) {
      setDeliveryMessage({
        type: "danger",
        text: "Please select a valid purchase with an agreed price and no existing delivery request.",
      });

      return;
    }

    if (
      transportPrice === "" ||
      !Number.isFinite(Number(transportPrice)) ||
      Number(transportPrice) < 0
    ) {
      setDeliveryMessage({
        type: "danger",
        text: "Please enter a valid transport price.",
      });

      return;
    }

    setIsSubmittingDelivery(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          enquiryId,
          pickupLocation: pickupLocation.trim(),
          destination: destination.trim(),
          transportPrice: Number(transportPrice),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not create delivery request."
        );
      }

      setDeliveryMessage({
        type: "success",
        text: "Delivery request created successfully!",
      });

      setDeliveryForm({
        enquiryId: "",
        pickupLocation: "",
        destination: "",
        transportPrice: "",
      });

      // Refresh deliveries and enquiries after successful submission.
      const [loaded, enquiries] = await Promise.all([
        fetchDeliveries(),
        fetchBuyerEnquiries(),
      ]);

      setDeliveries(loaded.deliveries);
      setAvailableDeliveries(loaded.availableDeliveries);
      setBuyerEnquiries(enquiries);
    } catch (err) {
      setDeliveryMessage({
        type: "danger",
        text: err.message,
      });
    } finally {
      setIsSubmittingDelivery(false);
    }
  };

  // Refresh delivery information.
  const handleRefresh = async () => {
    const startTime = Date.now();

    setIsRefreshing(true);
    setError("");
    setActionMessage("");

    try {
      const loaded = await fetchDeliveries();

      setDeliveries(loaded.deliveries);
      setAvailableDeliveries(loaded.availableDeliveries);

      if (role === "buyer") {
        setIsLoadingEnquiries(true);

        const enquiries = await fetchBuyerEnquiries();

        setBuyerEnquiries(enquiries);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoadingEnquiries(false);

      const elapsedTime = Date.now() - startTime;
      const remainingTime = Math.max(0, 500 - elapsedTime);

      setTimeout(() => {
        setIsRefreshing(false);
      }, remainingTime);
    }
  };

  // Accept an available delivery as a driver.
  const handleAccept = async (deliveryId) => {
    setActiveRequest(deliveryId);
    setError("");
    setActionMessage("");

    try {
      const response = await fetch(`${API_URL}/${deliveryId}/accept`, {
        method: "PATCH",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not accept delivery.");
      }

      setActionMessage("Delivery accepted successfully.");

      const loaded = await fetchDeliveries();

      setDeliveries(loaded.deliveries);
      setAvailableDeliveries(loaded.availableDeliveries);
    } catch (err) {
      setError(err.message);
    } finally {
      setActiveRequest(null);
    }
  };

  // Update the status of an assigned delivery.
  const handleStatusUpdate = async (deliveryId, status) => {
    setActiveRequest(deliveryId);
    setError("");
    setActionMessage("");

    try {
      const response = await fetch(`${API_URL}/${deliveryId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not update delivery status."
        );
      }

      setActionMessage("Delivery status updated successfully.");

      const loaded = await fetchDeliveries();

      setDeliveries(loaded.deliveries);
      setAvailableDeliveries(loaded.availableDeliveries);
    } catch (err) {
      setError(err.message);
    } finally {
      setActiveRequest(null);
    }
  };

  // Submit a rating for another participant in a completed delivery.
  const handleSubmitRating = async (deliveryId, revieweeId) => {
    const ratingKey = `${deliveryId}-${revieweeId}`;
    const score = Number(ratingScores[ratingKey]);
    const comment = ratingComments[ratingKey] || "";

    if (!Number.isInteger(score) || score < 1 || score > 5) {
      setRatingMessages((previous) => ({
        ...previous,
        [ratingKey]: {
          type: "danger",
          text: "Please select a rating between 1 and 5 stars.",
        },
      }));

      return;
    }

    try {
      setRatingMessages((previous) => ({
        ...previous,
        [ratingKey]: {
          type: "info",
          text: "Submitting rating...",
        },
      }));

      const response = await fetch(RATING_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          deliveryId,
          revieweeId,
          score,
          comment,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not submit rating.");
      }

      setRatingMessages((previous) => ({
        ...previous,
        [ratingKey]: {
          type: "success",
          text: "Rating submitted successfully!",
        },
      }));
    } catch (error) {
      setRatingMessages((previous) => ({
        ...previous,
        [ratingKey]: {
          type: "danger",
          text: error.message,
        },
      }));
    }
  };

  // Reusable rating form.
  const renderRatingForm = (deliveryId, reviewee, label) => {
    if (!reviewee?._id) {
      return null;
    }

    const ratingKey = `${deliveryId}-${reviewee._id}`;
    const message = ratingMessages[ratingKey];

    return (
      <div className="border rounded p-3 mt-3">
        <h6 className="fw-bold">Rate {label}</h6>

        <label className="form-label" htmlFor={`score-${ratingKey}`}>
          Your rating
        </label>

        <select
          id={`score-${ratingKey}`}
          className="form-select mb-3"
          value={ratingScores[ratingKey] || ""}
          onChange={(event) =>
            setRatingScores((previous) => ({
              ...previous,
              [ratingKey]: event.target.value,
            }))
          }
          disabled={
            message?.type === "success" || message?.type === "info"
          }
        >
          <option value="">Select stars</option>
          <option value="5">5 - Excellent</option>
          <option value="4">4 - Very good</option>
          <option value="3">3 - Good</option>
          <option value="2">2 - Fair</option>
          <option value="1">1 - Poor</option>
        </select>

        <label className="form-label" htmlFor={`comment-${ratingKey}`}>
          Comment (optional)
        </label>

        <textarea
          id={`comment-${ratingKey}`}
          className="form-control mb-3"
          rows="2"
          maxLength="500"
          placeholder="Share your experience..."
          value={ratingComments[ratingKey] || ""}
          onChange={(event) =>
            setRatingComments((previous) => ({
              ...previous,
              [ratingKey]: event.target.value,
            }))
          }
          disabled={
            message?.type === "success" || message?.type === "info"
          }
        />

        {message && (
          <div
            className={`alert alert-${message.type} py-2`}
            role="status"
          >
            {message.text}
          </div>
        )}

        <button
          type="button"
          className="btn btn-outline-success w-100"
          onClick={() => handleSubmitRating(deliveryId, reviewee._id)}
          disabled={
            !ratingScores[ratingKey] ||
            message?.type === "success" ||
            message?.type === "info"
          }
        >
          Submit Rating
        </button>
      </div>
    );
  };

  // Loading state.
  if (isAuthLoading || isLoading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>

        <p className="mt-3">Loading transport information...</p>
      </div>
    );
  }

  // Only buyers, farmers and drivers can access this page.
  if (!["buyer", "driver", "farmer"].includes(role)) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning">
          Transport services are available to buyers, farmers, and drivers.
        </div>
      </div>
    );
  }

  // Only show purchases that have an agreed price and no delivery request.
  const eligibleEnquiries = buyerEnquiries.filter((enquiry) => {
    const alreadyHasDelivery = deliveries.some(
      (delivery) =>
        String(delivery.enquiry?._id || delivery.enquiry) ===
        String(enquiry._id)
    );

    return (
      enquiry.status === "accepted" &&
      enquiry.negotiationStatus === "agreed" &&
      !alreadyHasDelivery
    );
  });

  // Filter and sort assigned deliveries.
  const filteredDeliveries = deliveries
    .filter((delivery) => {
      const searchTerm = deliverySearch.trim().toLowerCase();

      const listing = delivery.enquiry?.listing;

      const searchableFields = [
        delivery._id,
        delivery.status,
        delivery.pickupLocation,
        delivery.destination,
        delivery.buyer?.name,
        delivery.farmer?.name,
        delivery.driver?.name,
        listing?.type,
        listing?.category,
      ];

      const matchesSearch =
        !searchTerm ||
        searchableFields.some((field) =>
          String(field || "").toLowerCase().includes(searchTerm)
        );

      const matchesStatus =
        statusFilter === "all" || delivery.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();

      return dateSort === "newest"
        ? dateB - dateA
        : dateA - dateB;
    });

  // Driver dashboard summary calculations.
  const driverStats = [
    {
      label: "Available",
      count: availableDeliveries.length,
      icon: "bi-box-seam",
      color: "available",
    },
    {
      label: "Assigned",
      count: deliveries.filter((delivery) =>
        ["accepted", "picked_up"].includes(delivery.status)
      ).length,
      icon: "bi-truck",
      color: "assigned",
    },
    {
      label: "In Transit",
      count: deliveries.filter(
        (delivery) => delivery.status === "in_transit"
      ).length,
      icon: "bi-geo-alt",
      color: "transit",
    },
    {
      label: "Completed",
      count: deliveries.filter(
        (delivery) => delivery.status === "delivered"
      ).length,
      icon: "bi-check-circle",
      color: "completed",
    },
  ];

  // Buyer dashboard summary calculations

const buyerFarmerStats = [
  {
    label: "Total Deliveries",
    count: deliveries.length,
    icon: "bi-box-seam",
    color: "available",
  },
  {
    label: "In Transit",
    count: deliveries.filter(
      (delivery) => delivery.status === "in_transit"
    ).length,
    icon: "bi-truck",
    color: "transit",
  },
  {
    label: "Awaiting Driver",
    count: deliveries.filter(
      (delivery) => delivery.status === "pending"
    ).length,
    icon: "bi-clock",
    color: "assigned",
  },
  {
    label: "Delivered",
    count: deliveries.filter(
      (delivery) => delivery.status === "delivered"
    ).length,
    icon: "bi-check-circle",
    color: "completed",
  },
];

  // Reusable delivery search and filter controls.
  const renderDeliveryFilters = () => (
    <section className="delivery-filters card shadow-sm mb-4">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <h5 className="fw-bold mb-0">Find Deliveries</h5>

          <span className="text-muted small">
            {filteredDeliveries.length} of {deliveries.length} deliveries
          </span>
        </div>

        <div className="row g-3">
          <div className="col-md-5">
            <label className="form-label" htmlFor="deliverySearch">
              Search deliveries
            </label>

            <input
              id="deliverySearch"
              type="search"
              className="form-control"
              placeholder="Search by location, person or material..."
              value={deliverySearch}
              onChange={(event) => setDeliverySearch(event.target.value)}
            />
          </div>

          <div className="col-md-4">
            <label className="form-label" htmlFor="statusFilter">
              Delivery status
            </label>

            <select
              id="statusFilter"
              className="form-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="picked_up">Picked up</option>
              <option value="in_transit">In transit</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="col-md-3">
            <label className="form-label" htmlFor="dateSort">
              Sort by date
            </label>

            <select
              id="dateSort"
              className="form-select"
              value={dateSort}
              onChange={(event) => setDateSort(event.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        {(deliverySearch ||
          statusFilter !== "all" ||
          dateSort !== "newest") && (
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary mt-3"
            onClick={() => {
              setDeliverySearch("");
              setStatusFilter("all");
              setDateSort("newest");
            }}
          >
            Clear filters
          </button>
        )}
      </div>
    </section>
  );

  // Reusable empty state for filtered delivery lists.
  const renderDeliveryEmptyState = () => (
    <div className="alert alert-info">
      {deliveries.length === 0
        ? "You do not have any deliveries yet."
        : "No deliveries match your search or selected filters."}
    </div>
  );

const renderSummaryCards = (stats) => {
  return (
    <div className="row g-3 dashboard-summary mb-4">
      {stats.map((stat) => (
        <div className="col-6 col-lg-3" key={stat.label}>
          <div className={`driver-stat-card ${stat.color}`}>
            <div className="driver-stat-icon">
              <i className={`bi ${stat.icon}`}></i>
            </div>

            <div>
              <p className="driver-stat-label">{stat.label}</p>
              <h3 className="driver-stat-count">{stat.count}</h3>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

  return (
    <div className="container py-5">
      {/* PAGE HEADER */}
      <div className="mb-4">
        <h1 className="fw-bold text-success">
          {role === "buyer"
            ? "My Deliveries"
            : role === "farmer"
              ? "Farmer Delivery Dashboard"
              : "Driver Transport Dashboard"}
        </h1>

        <p className="text-muted">
          {role === "buyer"
            ? "Track your delivery requests and view driver information."
            : role === "farmer"
              ? "Track deliveries for your products and rate your buyers."
              : "Find available deliveries and manage your assigned requests."}
        </p>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {/* ACTION MESSAGE */}
      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {/* REFRESH BUTTON */}
      <div className="d-flex justify-content-end mb-3">
        <button
          type="button"
          className="btn btn-outline-success"
          onClick={handleRefresh}
          disabled={isRefreshing || Boolean(activeRequest)}
        >
          {isRefreshing ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-2"
                role="status"
                aria-hidden="true"
              ></span>
              Refreshing...
            </>
          ) : (
            <>
              <i className="bi bi-arrow-clockwise me-2"></i>
              Refresh
            </>
          )}
        </button>
      </div>

      {/* BUYER VIEW */}
      {role === "buyer" && (
        <section>
          {renderSummaryCards(buyerFarmerStats)}
          <div className="card shadow-sm mb-4">
            <div className="card-body">
              <h4 className="fw-bold mb-3">Request Transport</h4>

              <p className="text-muted">
                Select a purchase with an agreed price and provide the
                transport details.
              </p>

              {deliveryMessage.text && (
                <div
                  className={`alert alert-${deliveryMessage.type}`}
                  role="status"
                >
                  {deliveryMessage.text}
                </div>
              )}

              {isLoadingEnquiries ? (
                <p>Loading your enquiries...</p>
              ) : (
                <form onSubmit={handleCreateDelivery}>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="enquiryId">
                      Agreed Purchase
                    </label>

                    <select
                      id="enquiryId"
                      name="enquiryId"
                      className="form-select"
                      value={deliveryForm.enquiryId}
                      onChange={handleDeliveryFormChange}
                      required
                    >
                      <option value="">
                        Select an agreed purchase
                      </option>

                      {eligibleEnquiries.map((enquiry) => (
                        <option key={enquiry._id} value={enquiry._id}>
                          {enquiry.listing?.type ||
                            enquiry.listing?.category ||
                            "Agricultural material"}{" "}
                          — {enquiry.requestedQuantity} units — KSh{" "}
                          {enquiry.agreedPrice?.toLocaleString() || "N/A"}
                        </option>
                      ))}
                    </select>

                    {eligibleEnquiries.length === 0 && (
                      <div className="form-text">
                        No eligible purchases found. A purchase must be
                        accepted and have an agreed price before requesting
                        transport.
                      </div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label" htmlFor="pickupLocation">
                      Pickup Location
                    </label>

                    <input
                      id="pickupLocation"
                      name="pickupLocation"
                      type="text"
                      className="form-control"
                      value={deliveryForm.pickupLocation}
                      onChange={handleDeliveryFormChange}
                      placeholder="Enter farmer's pickup location"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label" htmlFor="destination">
                      Delivery Destination
                    </label>

                    <input
                      id="destination"
                      name="destination"
                      type="text"
                      className="form-control"
                      value={deliveryForm.destination}
                      onChange={handleDeliveryFormChange}
                      placeholder="Enter delivery destination"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label" htmlFor="transportPrice">
                      Transport Price (KSh)
                    </label>

                    <input
                      id="transportPrice"
                      name="transportPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      value={deliveryForm.transportPrice}
                      onChange={handleDeliveryFormChange}
                      placeholder="Enter transport cost"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-success w-100"
                    disabled={
                      isSubmittingDelivery ||
                      eligibleEnquiries.length === 0
                    }
                  >
                    {isSubmittingDelivery
                      ? "Creating Request..."
                      : "Create Delivery Request"}
                  </button>
                </form>
              )}
            </div>
          </div>

          <h3 className="fw-bold mb-3">My Delivery Requests</h3>

          {renderDeliveryFilters()}

          {filteredDeliveries.length === 0 ? (
            renderDeliveryEmptyState()
          ) : (
            <div className="row g-4">
              {filteredDeliveries.map((delivery) => (
                <div className="col-md-6" key={delivery._id}>
                  <div className="card h-100 shadow-sm">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-start mb-3">
                        <h5 className="card-title fw-bold">
                          Delivery #{delivery._id.slice(-6)}
                        </h5>

                        <span className="badge bg-success">
                          {formatStatus(delivery.status)}
                        </span>
                      </div>

                      <DeliveryProgress status={delivery.status} />

                      <p>
                        <strong>Pickup:</strong> {delivery.pickupLocation}
                      </p>

                      <p>
                        <strong>Destination:</strong> {delivery.destination}
                      </p>

                      <p>
                        <strong>Quantity:</strong> {delivery.quantity}
                      </p>

                      <p>
                        <strong>Product price:</strong> KSh{" "}
                        {delivery.enquiry?.agreedPrice?.toLocaleString() ??
                          "N/A"}
                      </p>

                      <p>
                        <strong>Transport cost:</strong> KSh{" "}
                        {delivery.transportPrice?.toLocaleString() ?? "N/A"}
                      </p>

                      <hr />

                      <h6 className="fw-bold">Farmer information</h6>

                      <p className="mb-1">
                        {delivery.farmer?.name || "Not available"}
                      </p>

                      <p className="text-muted">
                        {delivery.farmer?.phone || "Phone not available"}
                      </p>

                      <RatingDisplay userId={delivery.farmer?._id} />

                      <h6 className="fw-bold mt-3">
                        Driver information
                      </h6>

                      {delivery.driver ? (
                        <>
                          <p className="mb-1">{delivery.driver.name}</p>
                          <p className="text-muted">
                            {delivery.driver.phone}
                          </p>
                          <RatingDisplay userId={delivery.driver?._id} />
                        </>
                      ) : (
                        <p className="text-muted">
                          Waiting for a driver to accept this delivery.
                        </p>
                      )}

                      {delivery.status === "delivered" && (
                        <>
                          {renderRatingForm(
                            delivery._id,
                            delivery.farmer,
                            "Farmer"
                          )}

                          {delivery.driver &&
                            renderRatingForm(
                              delivery._id,
                              delivery.driver,
                              "Driver"
                            )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* FARMER VIEW */}
      {role === "farmer" && (
        <section>
          {renderSummaryCards(buyerFarmerStats)}
          {renderDeliveryFilters()}

          {filteredDeliveries.length === 0 ? (
            renderDeliveryEmptyState()
          ) : (
            <div className="row g-4">
              {filteredDeliveries.map((delivery) => (
                <div className="col-md-6" key={delivery._id}>
                  <div className="card h-100 shadow-sm">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-start mb-3">
                        <h5 className="card-title fw-bold">
                          Delivery #{delivery._id.slice(-6)}
                        </h5>

                        <span className="badge bg-success">
                          {formatStatus(delivery.status)}
                        </span>
                      </div>

                      <DeliveryProgress status={delivery.status} />

                      <p>
                        <strong>Pickup:</strong> {delivery.pickupLocation}
                      </p>

                      <p>
                        <strong>Destination:</strong> {delivery.destination}
                      </p>

                      <p>
                        <strong>Quantity:</strong> {delivery.quantity}
                      </p>

                      <p>
                        <strong>Transport cost:</strong> KSh{" "}
                        {delivery.transportPrice?.toLocaleString() ?? "N/A"}
                      </p>

                      <hr />

                      <h6 className="fw-bold">Buyer information</h6>

                      <p className="mb-1">
                        {delivery.buyer?.name ||
                          "Buyer information unavailable"}
                      </p>

                      <p className="text-muted">
                        {delivery.buyer?.phone || "Phone not available"}
                      </p>

                      <RatingDisplay userId={delivery.buyer?._id} />

                      <h6 className="fw-bold mt-3">
                        Driver information
                      </h6>

                      {delivery.driver ? (
                        <>
                          <p className="mb-1">{delivery.driver.name}</p>
                          <p className="text-muted">
                            {delivery.driver.phone}
                          </p>
                          <RatingDisplay userId={delivery.driver?._id} />
                        </>
                      ) : (
                        <p className="text-muted">
                          Waiting for a driver to accept this delivery.
                        </p>
                      )}

                      {delivery.status === "delivered" &&
                        renderRatingForm(
                          delivery._id,
                          delivery.buyer,
                          "Buyer"
                        )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* DRIVER VIEW */}
      {role === "driver" && (
        <>
          {/* DRIVER DASHBOARD SUMMARY */}
          <section className="driver-dashboard-summary mb-5">
            <div className="row g-3">
              {driverStats.map((stat) => (
                <div className="col-6 col-lg-3" key={stat.label}>
                  <div className={`driver-stat-card ${stat.color}`}>
                    <div className="driver-stat-icon">
                      <i className={`bi ${stat.icon}`}></i>
                    </div>

                    <div>
                      <p className="driver-stat-label">{stat.label}</p>
                      <h3 className="driver-stat-count">{stat.count}</h3>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* AVAILABLE DELIVERIES */}
          <section className="mb-5">
            <h3 className="fw-bold mb-3">Available Deliveries</h3>

            {availableDeliveries.length === 0 ? (
              <div className="alert alert-info">
                There are currently no available deliveries.
              </div>
            ) : (
              <div className="row g-4">
                {availableDeliveries.map((delivery) => (
                  <div className="col-md-6" key={delivery._id}>
                    <div className="card h-100 shadow-sm">
                      <div className="card-body">
                        <h5 className="fw-bold">
                          Delivery #{delivery._id.slice(-6)}
                        </h5>

                        <p>
                          <strong>Pickup:</strong> {delivery.pickupLocation}
                        </p>

                        <p>
                          <strong>Destination:</strong> {delivery.destination}
                        </p>

                        <p>
                          <strong>Quantity:</strong> {delivery.quantity}
                        </p>

                        <p>
                          <strong>Transport payment:</strong> KSh{" "}
                          {delivery.transportPrice?.toLocaleString() ??
                            "N/A"}
                        </p>

                        <p>
                          <strong>Farmer:</strong>{" "}
                          {delivery.farmer?.name || "Not available"}
                        </p>

                        <button
                          type="button"
                          className="btn btn-success w-100 mt-2"
                          onClick={() => handleAccept(delivery._id)}
                          disabled={Boolean(activeRequest)}
                        >
                          {activeRequest === delivery._id
                            ? "Accepting..."
                            : "Accept Delivery"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <hr className="my-5" />

          {/* ASSIGNED DELIVERIES */}
          <section>
            <h3 className="fw-bold mb-3">
              My Assigned Deliveries
            </h3>

            {renderDeliveryFilters()}

            {filteredDeliveries.length === 0 ? (
              renderDeliveryEmptyState()
            ) : (
              <div className="row g-4">
                {filteredDeliveries.map((delivery) => (
                  <div className="col-md-6" key={delivery._id}>
                    <div className="card h-100 shadow-sm">
                      <div className="card-body">
                        <div className="d-flex justify-content-between align-items-start mb-3">
                          <h5 className="fw-bold">
                            Delivery #{delivery._id.slice(-6)}
                          </h5>

                          <span className="badge bg-success">
                            {formatStatus(delivery.status)}
                          </span>
                        </div>

                        <DeliveryProgress status={delivery.status} />

                        <p>
                          <strong>Pickup:</strong> {delivery.pickupLocation}
                        </p>

                        <p>
                          <strong>Destination:</strong> {delivery.destination}
                        </p>

                        <p>
                          <strong>Quantity:</strong> {delivery.quantity}
                        </p>

                        <p>
                          <strong>Transport payment:</strong> KSh{" "}
                          {delivery.transportPrice?.toLocaleString() ??
                            "N/A"}
                        </p>

                        <p>
                          <strong>Buyer:</strong>{" "}
                          {delivery.buyer?.name ||
                            "Buyer information unavailable"}
                        </p>

                        <RatingDisplay userId={delivery.buyer?._id} />

                        {/* DRIVER UPDATES DELIVERY STATUS */}
                        {nextStatus[delivery.status] && (
                          <button
                            type="button"
                            className="btn btn-primary w-100 mt-2"
                            onClick={() =>
                              handleStatusUpdate(
                                delivery._id,
                                nextStatus[delivery.status]
                              )
                            }
                            disabled={Boolean(activeRequest)}
                          >
                            {activeRequest === delivery._id
                              ? "Updating..."
                              : `Mark as ${formatStatus(
                                  nextStatus[delivery.status]
                                )}`}
                          </button>
                        )}

                        {delivery.status === "delivered" && (
                          <div className="alert alert-success mt-3 mb-0">
                            This delivery has been completed.
                          </div>
                        )}

                        {/* DRIVER CAN RATE BUYER */}
                        {delivery.status === "delivered" &&
                          renderRatingForm(
                            delivery._id,
                            delivery.buyer,
                            "Buyer"
                          )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default GetTransport;
