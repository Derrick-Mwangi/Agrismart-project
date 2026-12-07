
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, isAuthLoading, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();

      navigate("/login", {
        replace: true,
        state: {
          successMessage: "You have logged out successfully.",
        },
      });
    } catch (error) {
      console.error("Could not log out:", error);
    }
  };

  const navLinkClass = ({ isActive }) =>
    `nav-link agri-nav-link px-lg-3 ${isActive ? "active" : ""}`;

  return (
    <nav className="navbar navbar-expand-lg agri-navbar">
      <div className="container">

        {/* Brand */}
        <Link className="navbar-brand agri-brand" to="/">
          Agri<span>Smart</span>
        </Link>

        {/* Mobile menu button */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarContent"
          aria-controls="navbarContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarContent">
          <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">

            <li className="nav-item">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
            </li>

            {!isAuthLoading && (
              <>
                {/* Logged-out navigation */}
                {!user && (
                  <>
                    <li className="nav-item">
                      <NavLink to="/listings" className={navLinkClass}>
                        Waste Listings
                      </NavLink>
                    </li>

                    <li className="nav-item">
                      <NavLink to="/transport" className={navLinkClass}>
                        Get Transport
                      </NavLink>
                    </li>

                    <li className="nav-item">
                      <NavLink to="/login" className={navLinkClass}>
                        Login
                      </NavLink>
                    </li>

                    <li className="nav-item ms-lg-2">
                      <NavLink
                        to="/register"
                        className="btn btn-success btn-sm px-4 py-2"
                      >
                        Get Started
                      </NavLink>
                    </li>
                  </>
                )}

                {/* Farmer navigation */}
                {user?.role === "farmer" && (
                  <>
                    <li className="nav-item">
                      <NavLink to="/listings" className={navLinkClass}>
                        Waste Listings
                      </NavLink>
                    </li>

                    <li className="nav-item">
                      <NavLink to="/my-listings" className={navLinkClass}>
                        My Listings
                      </NavLink>
                    </li>

                    <li className="nav-item">
                      <NavLink to="/farmer-enquiries" className={navLinkClass}>
                        Incoming Enquiries
                      </NavLink>
                    </li>

                    <li className="nav-item">
                      <NavLink to="/create-listing" className={navLinkClass}>
                        Create Listing
                      </NavLink>
                    </li>

                    <li className="nav-item">
                      <NavLink to="/transport" className={navLinkClass}>
                        Get Transport
                      </NavLink>
                    </li>
                  </>
                )}

                {/* Buyer navigation */}
                {user?.role === "buyer" && (
                  <>
                    <li className="nav-item">
                      <NavLink to="/listings" className={navLinkClass}>
                        Waste Listings
                      </NavLink>
                    </li>

                    <li className="nav-item">
                      <NavLink to="/my-enquiries" className={navLinkClass}>
                        My Enquiries
                      </NavLink>
                    </li>

                    <li className="nav-item">
                      <NavLink to="/transport" className={navLinkClass}>
                        Get Transport
                      </NavLink>
                    </li>
                  </>
                )}

                {/* Driver navigation */}
                {user?.role === "driver" && (
                  <li className="nav-item">
                    <NavLink to="/transport" className={navLinkClass}>
                      Get Transport
                    </NavLink>
                  </li>
                )}

                {/* Account dropdown */}
                {user && (
                  <li className="nav-item dropdown ms-lg-3">
                    <button
                      className="btn btn-outline-success dropdown-toggle agri-account-button"
                      type="button"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                    >
                      {user.name || "My Account"}
                    </button>

                    <ul className="dropdown-menu dropdown-menu-end mt-lg-2">
                      <li>
                        <span className="dropdown-item-text">
                          <strong>{user.role}</strong>
                        </span>
                      </li>

                      <li>
                        <hr className="dropdown-divider" />
                      </li>

                      <li>
                        <button
                          type="button"
                          className="dropdown-item text-danger"
                          onClick={handleLogout}
                        >
                          Logout
                        </button>
                      </li>
                    </ul>
                  </li>
                )}
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
