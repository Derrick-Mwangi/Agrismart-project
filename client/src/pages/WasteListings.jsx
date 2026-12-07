
import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import ListingCard from "../components/ListingCard";

const API_URL = "http://localhost:5000/api/listings";

const categories = [
  { value: "all", label: "All Waste Types" },
  { value: "crop residue", label: "Crop Residue" },
  { value: "animal waste", label: "Animal Waste" },
  { value: "food processing waste", label: "Food Processing Waste" },
  { value: "other", label: "Other" },
];

function WasteListings() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const location = useLocation();
  const successMessage = location.state?.successMessage;

  useEffect(() => {
    const fetchListings = async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("We couldn't load the listings. Please try again.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("The server returned an unexpected response.");
        }

        setListings(data);
      } catch (error) {
        console.error("Fetching listings error:", error);
        setErrorMessage(error.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchListings();
  }, [retryCount]);

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredListings = listings.filter((listing) => {
    const searchableFields = [
      listing.type,
      listing.description,
      listing.location,
      listing.category,
    ];

    const matchesSearch = searchableFields.some((field) =>
      String(field || "").toLowerCase().includes(normalizedSearch)
    );

    const normalizedCategory = String(listing.category || "")
      .trim()
      .toLowerCase();

    const matchesCategory =
      selectedCategory === "all" ||
      normalizedCategory === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCategory("all");
  };

  return (
    <main className="container py-5">
      <div className="text-center mb-4">
        <span className="badge bg-success-subtle text-success mb-3">
          WASTE TO VALUE MARKETPLACE
        </span>

        <h1 className="fw-bold">Agricultural Waste Marketplace</h1>

        <p className="text-muted mx-auto" style={{ maxWidth: "650px" }}>
          Explore available farm by-products, compare prices, and connect
          with farmers offering useful materials for reuse and sustainable
          production.
        </p>
      </div>

      {successMessage && (
        <div className="alert alert-success" role="alert">
          {successMessage}
        </div>
      )}

      <section className="row g-3 align-items-center mb-4">
        <div className="col-md-8">
          <label htmlFor="listing-search" className="form-label">
            Search listings
          </label>

          <input
            id="listing-search"
            type="search"
            className="form-control"
            placeholder="Search by product, description, or location..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div className="col-md-4">
          <label htmlFor="listing-category" className="form-label">
            Filter by category
          </label>

          <select
            id="listing-category"
            className="form-select"
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
          >
            {categories.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <p className="text-muted mb-0">
          {isLoading
            ? "Loading listings..."
            : `Showing ${filteredListings.length} of ${listings.length} listings`}
        </p>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={clearFilters}
          disabled={!searchTerm && selectedCategory === "all"}
        >
          Clear filters
        </button>
      </div>

      {isLoading && (
        <div className="text-center py-5" role="status">
          <div className="spinner-border text-success" aria-hidden="true" />
          <p className="text-muted mt-3 mb-0">Loading available listings...</p>
        </div>
      )}

      {!isLoading && errorMessage && (
        <div className="alert alert-danger text-center py-4" role="alert">
          <p className="mb-3">{errorMessage}</p>

          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && filteredListings.length === 0 && (
        <div className="text-center py-5">
          <h2 className="h4">No listings found</h2>
          <p className="text-muted">
            Try another search term or choose a different category.
          </p>

          <button
            type="button"
            className="btn btn-outline-success"
            onClick={clearFilters}
          >
            View all listings
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && filteredListings.length > 0 && (
        <div className="row g-4">
          {filteredListings.map((listing) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      )}
    </main>
  );
}

export default WasteListings;
