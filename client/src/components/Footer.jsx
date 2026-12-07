
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="agri-footer">
      <div className="container">
        <div className="row gy-4">
          {/* Brand and description */}
          <div className="col-lg-6 col-md-12">
            <Link to="/" className="agri-footer-brand">
              Agri<span>Smart</span>
            </Link>

            <p className="agri-footer-description">
              Connecting farmers, buyers, and transport providers in one
              simple marketplace. Turning agricultural waste into valuable
              resources and new opportunities.
            </p>
          </div>

          {/* Marketplace links */}
          <div className="col-lg-3 col-md-6 col-6">
            <h3 className="agri-footer-heading">Marketplace</h3>

            <ul className="agri-footer-links">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/listings">Browse Waste</Link>
              </li>
              <li>
                <Link to="/transport">Get Transport</Link>
              </li>
            </ul>
          </div>

          {/* Account links */}
          <div className="col-lg-3 col-md-6 col-6">
            <h3 className="agri-footer-heading">Your Account</h3>

            <ul className="agri-footer-links">
              <li>
                <Link to="/register">Create Account</Link>
              </li>
              <li>
                <Link to="/login">Sign In</Link>
              </li>
              <li>
                <Link to="/listings">Explore Listings</Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="agri-footer-bottom">
          <p className="mb-0">
            © {new Date().getFullYear()} AgriSmart. All rights reserved.
          </p>

          <p className="mb-0">
            Building value through sustainable agriculture.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
