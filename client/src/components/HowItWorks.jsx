
const steps = [
  {
    number: "01",
    icon: "🌾",
    title: "Farmer",
    subtitle: "Turn waste into income",
    description:
      "Farmers list agricultural waste and by-products on AgriSmart, connecting with buyers who need these valuable materials.",
    color: "farmer",
  },
  {
    number: "02",
    icon: "🛒",
    title: "Buyer",
    subtitle: "Find valuable materials",
    description:
      "Buyers discover available agricultural materials, compare listings, and connect with farmers to negotiate prices.",
    color: "buyer",
  },
  {
    number: "03",
    icon: "🚚",
    title: "Transport Provider",
    subtitle: "Move materials efficiently",
    description:
      "Transport providers find delivery requests and help move agricultural materials from farms to buyers.",
    color: "transport",
  },
];

function HowItWorks() {
  return (
    <section className="agri-how-section">
      <div className="container">

        {/* Section heading */}
        <div className="agri-section-heading text-center">
          <span className="agri-section-label">SIMPLE PROCESS</span>

          <h2>
            How <span>AgriSmart</span> Works
          </h2>

          <p>
            Three simple steps connect agricultural resources with the people
            who need them. Together, we turn waste into opportunity.
          </p>
        </div>

        {/* Steps */}
        <div className="row g-4 agri-steps-row">
          {steps.map((step) => (
            <div className="col-md-4" key={step.number}>
              <div className={`agri-step-card ${step.color}`}>

                <div className="agri-step-top">
                  <span className="agri-step-number">
                    STEP {step.number}
                  </span>

                  <span className="agri-step-icon" aria-hidden="true">
                    {step.icon}
                  </span>
                </div>

                <h3>{step.title}</h3>

                <h4>{step.subtitle}</h4>

                <p>{step.description}</p>

                <div className="agri-step-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

              </div>
            </div>
          ))}
        </div>

        {/* Closing message */}
        <div className="agri-how-footer text-center">
          <p>
            One marketplace. Three roles. <strong>More value from every resource.</strong>
          </p>
        </div>

      </div>
    </section>
  );
}

export default HowItWorks;
