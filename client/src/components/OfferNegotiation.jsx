
import { useState } from "react";

function OfferNegotiation({ enquiry, role, onEnquiryUpdated }) {
  const [pricePerUnit, setPricePerUnit] = useState("");
  const [message, setMessage] = useState("");
  const [processing, setProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const negotiationStatus = enquiry.negotiationStatus || "not_started";
  const offerHistory = enquiry.offerHistory || [];

  const isBuyer = role === "buyer";
  const isFarmer = role === "farmer";

  const submitRequest = async (endpoint, action) => {
    try {
      setProcessing(true);
      setErrorMessage("");
      setSuccessMessage("");

      const body = { action };

      if (action === "counter") {
        body.pricePerUnit = Number(pricePerUnit);
        body.message = message;
      }

      const response = await fetch(
        `http://localhost:5000/api/enquiries/${enquiry._id}/${endpoint}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to process your offer.");
      }

      onEnquiryUpdated(data.enquiry);

      setPricePerUnit("");
      setMessage("");

      setSuccessMessage(data.message);
    } catch (error) {
      console.error("Negotiation request failed:", error);
      setErrorMessage(error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleInitialOffer = async () => {
    try {
      setProcessing(true);
      setErrorMessage("");
      setSuccessMessage("");

      const response = await fetch(
        `http://localhost:5000/api/enquiries/${enquiry._id}/offer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            pricePerUnit: Number(pricePerUnit),
            message,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit your offer.");
      }

      onEnquiryUpdated(data.enquiry);

      setPricePerUnit("");
      setMessage("");
      setSuccessMessage(data.message);
    } catch (error) {
      console.error("Initial offer failed:", error);
      setErrorMessage(error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleCounteroffer = () => {
    const endpoint = isBuyer ? "buyer-response" : "offer-response";

    submitRequest(endpoint, "counter");
  };

  const handleDecision = (action) => {
    const endpoint = isBuyer ? "buyer-response" : "offer-response";

    submitRequest(endpoint, action);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString();
  };

  if (enquiry.status !== "accepted") {
    return null;
  }

  return (
    <div className="border rounded p-3 mt-4">
      <h5 className="fw-bold mb-3">Price Negotiation</h5>

      <div className="mb-3">
        <strong>Negotiation status: </strong>
        <span className="badge bg-info text-dark">
          {negotiationStatus.replaceAll("_", " ")}
        </span>
      </div>

      {offerHistory.length > 0 && (
        <div className="mb-4">
          <h6 className="fw-bold">Offer History</h6>

          {offerHistory.map((offer, index) => (
            <div
              key={offer._id || index}
              className="bg-light rounded p-3 mb-2"
            >
              <div className="d-flex justify-content-between flex-wrap gap-2">
                <strong>
                  {offer.offeredBy?.role ||
                    (offer.offeredBy === enquiry.buyer?._id ||
                    offer.offeredBy === enquiry.buyer
                      ? "Buyer"
                      : "Farmer")}
                </strong>

                <span className="badge bg-secondary">
                  {offer.response}
                </span>
              </div>

              <h5 className="text-success mt-2 mb-1">
                KSh {Number(offer.pricePerUnit).toLocaleString()} /{" "}
                {enquiry.listing?.unit || "unit"}
              </h5>

              {offer.message && (
                <p className="mb-1">{offer.message}</p>
              )}

              <small className="text-muted">
                {formatDate(offer.createdAt)}
              </small>
            </div>
          ))}
        </div>
      )}

      {negotiationStatus === "agreed" && (
        <div className="alert alert-success">
          <strong>Price agreed!</strong>
          <p className="mb-1">
            Agreed price: KSh{" "}
            {Number(enquiry.agreedPrice).toLocaleString()} per{" "}
            {enquiry.listing?.unit || "unit"}.
          </p>
          <p className="mb-0">
            Estimated total: KSh{" "}
            {(
              Number(enquiry.agreedPrice) *
              Number(enquiry.requestedQuantity)
            ).toLocaleString()}
          </p>
        </div>
      )}

      {negotiationStatus === "declined" && (
        <div className="alert alert-danger">
          Price negotiation has been declined.
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-danger" role="alert">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="alert alert-success" role="alert">
          {successMessage}
        </div>
      )}

      {isBuyer && negotiationStatus === "not_started" && (
        <div>
          <h6 className="fw-bold">Submit your initial offer</h6>

          <OfferForm
            pricePerUnit={pricePerUnit}
            setPricePerUnit={setPricePerUnit}
            message={message}
            setMessage={setMessage}
            processing={processing}
            onSubmit={handleInitialOffer}
            buttonText="Submit Offer"
          />
        </div>
      )}

      {isFarmer && negotiationStatus === "awaiting_farmer" && (
        <div>
          <h6 className="fw-bold">Respond to the buyer's offer</h6>

          <div className="d-flex gap-2 flex-wrap mb-3">
            <button
              className="btn btn-success"
              disabled={processing}
              onClick={() => handleDecision("accept")}
            >
              Accept Offer
            </button>

            <button
              className="btn btn-outline-danger"
              disabled={processing}
              onClick={() => handleDecision("reject")}
            >
              Reject Offer
            </button>
          </div>

          <h6 className="fw-bold">Or make a counteroffer</h6>

          <OfferForm
            pricePerUnit={pricePerUnit}
            setPricePerUnit={setPricePerUnit}
            message={message}
            setMessage={setMessage}
            processing={processing}
            onSubmit={handleCounteroffer}
            buttonText="Submit Counteroffer"
          />
        </div>
      )}

      {isBuyer && negotiationStatus === "awaiting_buyer" && (
        <div>
          <h6 className="fw-bold">Respond to the farmer's counteroffer</h6>

          <div className="d-flex gap-2 flex-wrap mb-3">
            <button
              className="btn btn-success"
              disabled={processing}
              onClick={() => handleDecision("accept")}
            >
              Accept Counteroffer
            </button>

            <button
              className="btn btn-outline-danger"
              disabled={processing}
              onClick={() => handleDecision("reject")}
            >
              Reject Counteroffer
            </button>
          </div>

          <h6 className="fw-bold">Or make another counteroffer</h6>

          <OfferForm
            pricePerUnit={pricePerUnit}
            setPricePerUnit={setPricePerUnit}
            message={message}
            setMessage={setMessage}
            processing={processing}
            onSubmit={handleCounteroffer}
            buttonText="Submit Counteroffer"
          />
        </div>
      )}

      {isFarmer && negotiationStatus === "awaiting_buyer" && (
        <p className="text-muted mb-0">
          Waiting for the buyer to respond to your counteroffer.
        </p>
      )}

      {isBuyer && negotiationStatus === "awaiting_farmer" && (
        <p className="text-muted mb-0">
          Your offer has been submitted. Waiting for the farmer's response.
        </p>
      )}
    </div>
  );
}

function OfferForm({
  pricePerUnit,
  setPricePerUnit,
  message,
  setMessage,
  processing,
  onSubmit,
  buttonText,
}) {
  return (
    <div>
      <div className="mb-3">
        <label className="form-label">Your price per unit (KSh)</label>

        <input
          type="number"
          className="form-control"
          min="0.01"
          step="0.01"
          value={pricePerUnit}
          onChange={(event) => setPricePerUnit(event.target.value)}
          placeholder="Enter your price"
          required
        />
      </div>

      <div className="mb-3">
        <label className="form-label">Message (optional)</label>

        <textarea
          className="form-control"
          rows="2"
          maxLength="500"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Add a message about your offer"
        />
      </div>

      <button
        type="button"
        className="btn btn-success"
        disabled={processing || !pricePerUnit || Number(pricePerUnit) <= 0}
        onClick={onSubmit}
      >
        {processing ? "Processing..." : buttonText}
      </button>
    </div>
  );
}

export default OfferNegotiation;
