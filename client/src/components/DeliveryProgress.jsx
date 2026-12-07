
import "./DeliveryProgress.css";

const stages = [
  {
    status: "accepted",
    label: "Accepted",
    description: "Driver accepted the request",
  },
  {
    status: "picked_up",
    label: "Picked Up",
    description: "Agricultural material collected",
  },
  {
    status: "in_transit",
    label: "In Transit",
    description: "Delivery is on its way",
  },
  {
    status: "delivered",
    label: "Delivered",
    description: "Delivery completed successfully",
  },
];

function DeliveryProgress({ status }) {
  const currentIndex = stages.findIndex(
    (stage) => stage.status === status
  );

  if (status === "cancelled") {
    return (
      <div className="delivery-cancelled">
        <span className="delivery-stage-icon">!</span>
        <div>
          <strong>Delivery Cancelled</strong>
          <p className="mb-0">This delivery is no longer active.</p>
        </div>
      </div>
    );
  }

  if (currentIndex === -1) {
    return null;
  }

  return (
    <div className="delivery-progress">
      <h6 className="fw-bold mb-4">Delivery Progress</h6>

      <div className="delivery-progress-track">
        {stages.map((stage, index) => {
          const completed = index <= currentIndex;
          const current = index === currentIndex;

          return (
            <div
              className={`delivery-progress-stage ${
                completed ? "completed" : ""
              } ${current ? "current" : ""}`}
              key={stage.status}
            >
              <div className="delivery-stage-marker">
                {completed ? (
                  <i className="bi bi-check-lg"></i>
                ) : (
                  <span>{index + 1}</span>
                )}
              </div>

              <div className="delivery-stage-content">
                <strong>{stage.label}</strong>
                <p>{stage.description}</p>

                {current && (
                  <span className="delivery-current-label">
                    Current Stage
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default DeliveryProgress;
