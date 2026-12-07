
import { Link } from "react-router-dom";

const featuredListings = [
  {
    id: 1,
    name: "Maize Stalks",
    image:
      "http://localhost:5000/images/Maize_stalks_-_geograph.org.uk_-_5359105.jpg",
    alt: "Maize stalks after harvesting",
    description:
      "Agricultural maize stalks available for livestock bedding and fuel.",
    price: 100,
    unit: "bag",
    location: "Nyeri",
    category: "Crop Residue",
  },
  {
    id: 2,
    name: "Coffee Husks",
    image: "http://localhost:5000/images/Coffee_husks.JPG",
    alt: "Coffee husks",
    description:
      "Coffee processing by-products suitable for biofuel and composting.",
    price: 120,
    unit: "bag",
    location: "Kiambu",
    category: "Processing Waste",
  },
  {
    id: 3,
    name: "Cow Manure",
    image:
      "http://localhost:5000/images/Cow_and_Buffalo_Dung_As_Manure.jpg",
    alt: "Cow manure used as agricultural fertilizer",
    description:
      "Organic cow manure available for soil improvement and composting.",
    price: 150,
    unit: "bag",
    location: "Nakuru",
    category: "Animal Waste",
  },
];

function FeaturedListings() {
  return (
    <section className="agri-featured-section">
      <div className="container">

        {/* Section heading */}
        <div className="agri-section-heading text-center">
          <span className="agri-section-label">
            EXPLORE THE MARKETPLACE
          </span>

          <h2>
            Featured <span>Listings</span>
          </h2>

          <p>
            Discover useful agricultural by-products available from farmers.
            Compare materials, explore prices, and connect with sellers.
          </p>
        </div>

        {/* Listing cards */}
        <div className="row g-4">
          {featuredListings.map((listing) => (
            <div className="col-md-6 col-lg-4" key={listing.id}>
              <article className="agri-listing-card">

                {/* Listing image */}
                <div className="agri-listing-image-wrapper">
                  <img
                    src={listing.image}
                    alt={listing.alt}
                    className="agri-listing-image"
                    loading="lazy"
                  />

                  <span className="agri-listing-category">
                    {listing.category}
                  </span>
                </div>

                {/* Listing information */}
                <div className="agri-listing-body">

                  <div className="agri-listing-location">
                    <span aria-hidden="true">📍</span>
                    {listing.location}
                  </div>

                  <h3>{listing.name}</h3>

                  <p className="agri-listing-description">
                    {listing.description}
                  </p>

                  <div className="agri-listing-divider"></div>

                  <div className="agri-listing-footer">
                    <div>
                      <span className="agri-price-label">Starting price</span>

                      <p className="agri-listing-price">
                        KSh {listing.price.toLocaleString("en-KE")}
                        <span> / {listing.unit}</span>
                      </p>
                    </div>

                    <Link
                      to="/listings"
                      className="agri-listing-button"
                    >
                      View Listings
                      <span aria-hidden="true"> →</span>
                    </Link>
                  </div>

                </div>
              </article>
            </div>
          ))}
        </div>

        {/* View all listings */}
        <div className="text-center mt-5">
          <Link to="/listings" className="agri-view-all-button">
            Explore All Listings
            <span aria-hidden="true"> →</span>
          </Link>
        </div>

      </div>
    </section>
  );
}

export default FeaturedListings;
