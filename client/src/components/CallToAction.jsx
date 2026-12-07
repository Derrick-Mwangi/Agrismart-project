
import { Link } from "react-router-dom";

function CallToAction() {
  return (
    <section className="agri-cta-section">
      <div className="container">
        <div className="agri-cta-content">

          <span className="agri-cta-label">
            BE PART OF THE CHANGE
          </span>

          <h2>
            Ready to Turn Waste into{" "}
            <span>Value?</span>
          </h2>

          <p>
            Join AgriSmart and connect with farmers, buyers, and transport
            providers in one marketplace. Whether you're looking to sell
            agricultural by-products or find useful materials, your next
            opportunity starts here.
          </p>

          <div className="agri-cta-actions">
            <Link to="/listings" className="agri-cta-primary">
              Browse Waste
              <span aria-hidden="true"> →</span>
            </Link>

            <Link to="/create-listing" className="agri-cta-secondary">
              Sell Waste
            </Link>
          </div>

          <div className="agri-cta-footer">
            Building value from agricultural resources.
          </div>

        </div>
      </div>
    </section>
  );
}

export default CallToAction;
