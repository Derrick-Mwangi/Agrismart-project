
import { Link } from "react-router-dom";

const img =
  "http://localhost:5000/images/A_pile_of_straw_after_extracting_grains.jpg";

function Home() {
  return (
    <section className="agri-hero">
      <div className="container">
        <div className="row align-items-center g-5">

          {/* Hero content */}
          <div className="col-lg-6">
            <div className="agri-hero-content">

              <span className="agri-hero-label">
                WASTE TO VALUE • SUSTAINABLE AGRICULTURE
              </span>

              <h1 className="agri-hero-title">
                Turn Agricultural Waste into{" "}
                <span>Value.</span>
              </h1>

              <p className="agri-hero-description">
                AgriSmart connects farmers, buyers, and transport providers
                in one simple marketplace. Farmers can turn agricultural
                waste and by-products into an additional source of income,
                while buyers can find useful materials at competitive prices.
                We also help users arrange reliable transportation, making
                it easier to move agricultural waste from the farm to where
                it is needed.
              </p>

              <div className="agri-hero-actions">
                <Link to="/listings" className="btn agri-btn-primary">
                  Browse Waste
                  <span aria-hidden="true"> →</span>
                </Link>

                <Link to="/create-listing" className="btn agri-btn-secondary">
                  Sell Waste
                </Link>
              </div>

              <div className="agri-hero-note">
                <span className="agri-note-dot"></span>
                Connecting agricultural resources with new opportunities
              </div>

            </div>
          </div>

          {/* Hero image */}
          <div className="col-lg-6">
            <div className="agri-hero-image-wrapper">
              <img
                src={img}
                alt="A pile of agricultural straw after grain harvesting"
                className="agri-hero-image"
              />

              <div className="agri-image-caption">
                <span className="agri-caption-icon">♻</span>
                <div>
                  <strong>Nothing goes to waste</strong>
                  <small>Turning by-products into opportunities</small>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

export default Home;
