import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

const API_URL = "http://localhost:5000/api/deliveries";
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

  const [deliveries, setDeliveries] = useState([]);
  const [availableDeliveries, setAvailableDeliveries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [activeRequest, setActiveRequest] = useState(null);

  const [ratingScores, setRatingScores] = useState({});
  const [ratingComments, setRatingComments] = useState({});
  const [ratingMessages, setRatingMessages] = useState({});

  // Fetch deliveries according to the logged-in user's role.
  const fetchDeliveries = useCallback(async () => {
    if (!user) {
      return { deliveries: [], availableDeliveries: [] };
    }

    const endpoint =
      user.role === "buyer"
        ? `${API_URL}/buyer`
        : user.role === "farmer"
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

    let availableDeliveries = [];

    // Only drivers need to see available deliveries.
    if (user.role === "driver") {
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

      availableDeliveries = availableData.deliveries || [];
    }

    return {
      deliveries: data.deliveries || [],
      availableDeliveries,
    };
  }, [user]);

  // Load deliveries when the authenticated user becomes available.
  useEffect(() => {
    if (isAuthLoading || !user) {
      return;
    }

    let isCurrent = true;

    fetchDeliveries()
      .then(
        ({
          deliveries: loadedDeliveries,
          availableDeliveries: loadedAvailableDeliveries,
        }) => {
          if (isCurrent) {
            setDeliveries(loadedDeliveries);
            setAvailableDeliveries(loadedAvailableDeliveries);
          }
        }
      )
      .catch((err) => {
        if (isCurrent) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [isAuthLoading, user, fetchDeliveries]);

  // Refresh delivery information.
  const handleRefresh = async () => {
    const startTime = Date.now();

    setIsRefreshing(true);
    setError("");

    try {
      const {
        deliveries: loadedDeliveries,
        availableDeliveries: loadedAvailableDeliveries,
      } = await fetchDeliveries();

      setDeliveries(loadedDeliveries);
      setAvailableDeliveries(loadedAvailableDeliveries);
    } catch (err) {
      setError(err.message);
    } finally {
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

      const {
        deliveries: loadedDeliveries,
        availableDeliveries: loadedAvailableDeliveries,
      } = await fetchDeliveries();

      setDeliveries(loadedDeliveries);
      setAvailableDeliveries(loadedAvailableDeliveries);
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

      const {
        deliveries: loadedDeliveries,
        availableDeliveries: loadedAvailableDeliveries,
      } = await fetchDeliveries();

      setDeliveries(loadedDeliveries);
      setAvailableDeliveries(loadedAvailableDeliveries);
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
  if (!["buyer", "driver", "farmer"].includes(user?.role)) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning">
          Transport services are available to buyers, farmers, and drivers.
        </div>
      </div>
    );
  }

  return (
    <div className="container py-5">
      {/* PAGE HEADER */}
      <div className="mb-4">
        <h1 className="fw-bold text-success">
          {user.role === "buyer"
            ? "My Deliveries"
            : user.role === "farmer"
              ? "Farmer Delivery Dashboard"
              : "Driver Transport Dashboard"}
        </h1>

        <p className="text-muted">
          {user.role === "buyer"
            ? "Track your delivery requests and view driver information."
            : user.role === "farmer"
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

      {/* ========================================= */}
      {/* BUYER VIEW */}
      {/* ========================================= */}

      {user.role === "buyer" && (
        <section>
          {deliveries.length === 0 ? (
            <div className="alert alert-info">
              You do not have any delivery requests yet.
            </div>
          ) : (
            <div className="row g-4">
              {deliveries.map((delivery) => (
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
                        <strong>Product price:</strong>{" "}
                        KSh{" "}
                        {delivery.enquiry?.agreedPrice?.toLocaleString() ??
                          "N/A"}
                      </p>

                      <p>
                        <strong>Transport cost:</strong>{" "}
                        KSh {delivery.transportPrice.toLocaleString()}
                      </p>

                      <hr />

                      <h6 className="fw-bold">Farmer information</h6>

                      <p className="mb-1">
                        {delivery.farmer?.name || "Not available"}
                      </p>

                      <p className="text-muted">
                        {delivery.farmer?.phone || "Phone not available"}
                      </p>

                      <h6 className="fw-bold mt-3">Driver information</h6>

                      {delivery.driver ? (
                        <>
                          <p className="mb-1">{delivery.driver.name}</p>

                          <p className="text-muted">
                            {delivery.driver.phone}
                          </p>
                        </>
                      ) : (
                        <p className="text-muted">
                          Waiting for a driver to accept this delivery.
                        </p>
                      )}

                      {/* BUYER CAN RATE FARMER AND DRIVER */}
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

      {/* ========================================= */}
      {/* FARMER VIEW */}
      {/* ========================================= */}

      {user.role === "farmer" && (
        <section>
          {deliveries.length === 0 ? (
            <div className="alert alert-info">
              You do not have any deliveries yet.
            </div>
          ) : (
            <div className="row g-4">
              {deliveries.map((delivery) => (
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
                        <strong>Transport cost:</strong>{" "}
                        KSh {delivery.transportPrice.toLocaleString()}
                      </p>

                      <hr />

                      <h6 className="fw-bold">Buyer information</h6>

                      <p className="mb-1">
                        {delivery.buyer?.name || "Buyer information unavailable"}
                      </p>

                      <p className="text-muted">
                        {delivery.buyer?.phone || "Phone not available"}
                      </p>

                      <h6 className="fw-bold mt-3">Driver information</h6>

                      {delivery.driver ? (
                        <>
                          <p className="mb-1">{delivery.driver.name}</p>

                          <p className="text-muted">
                            {delivery.driver.phone}
                          </p>
                        </>
                      ) : (
                        <p className="text-muted">
                          Waiting for a driver to accept this delivery.
                        </p>
                      )}

                      {/* FARMER CAN RATE BUYER */}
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

      {/* ========================================= */}
      {/* DRIVER VIEW */}
      {/* ========================================= */}

      {user.role === "driver" && (
        <>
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
                          <strong>Transport payment:</strong>{" "}
                          KSh {delivery.transportPrice.toLocaleString()}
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
            <h3 className="fw-bold mb-3">My Assigned Deliveries</h3>

            {deliveries.length === 0 ? (
              <div className="alert alert-info">
                You have not accepted any deliveries yet.
              </div>
            ) : (
              <div className="row g-4">
                {deliveries.map((delivery) => (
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
                          <strong>Transport payment:</strong>{" "}
                          KSh {delivery.transportPrice.toLocaleString()}
                        </p>

                        <p>
                          <strong>Buyer:</strong>{" "}
                          {delivery.buyer?.name ||
                            "Buyer information unavailable"}
                        </p>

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