import { Link } from "react-router-dom";

function CallToAction() {
  return (
    <section className="bg-secondary py-5">
      <div className="container text-center">
        <h2 className="text-white display-5 fw-bold mb-4">
          Ready to Turn Waste into Value?
        </h2>

        <p className="w-75 mx-auto mb-5 text-white-50">
          Join AgriSmart today and start connecting with buyers, sellers, and
          transport providers in your area. Whether you're a farmer looking to
          sell agricultural waste or a buyer seeking useful materials, AgriSmart
          makes it easy to find what you need.
        </p>

        <div className="d-flex justify-content-center gap-3 flex-wrap">
          <Link
            to="/listings"
            className="btn btn-primary rounded-pill px-4 py-2"
          >
            Browse Waste
          </Link>
          <Link
            to="/create-listing"
            className="btn btn-outline-success rounded-pill px-4 py-2"
          >
            Sell Waste
          </Link>
        </div>
      </div>
    </section>
  );
}

export default CallToAction;