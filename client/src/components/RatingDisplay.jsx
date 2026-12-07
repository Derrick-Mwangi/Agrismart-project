
import { useEffect, useState } from "react";

const RATING_API_URL = "http://localhost:5000/api/ratings";

function RatingDisplay({ userId }) {
  const [ratingData, setRatingData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();

    const fetchRatings = async () => {
      try {
        setError("");

        const response = await fetch(
          `${RATING_API_URL}/user/${userId}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load ratings.");
        }

        setRatingData(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    fetchRatings();

    return () => controller.abort();
  }, [userId]);

  if (!userId) {
    return (
      <p className="text-muted small mb-0">
        Rating information unavailable.
      </p>
    );
  }

  if (isLoading) {
    return (
      <p className="text-muted small mb-0">
        Loading ratings...
      </p>
    );
  }

  if (error) {
    return (
      <p className="text-danger small mb-0">
        {error}
      </p>
    );
  }

  if (!ratingData || ratingData.totalReviews === 0) {
    return (
      <p className="text-muted small mb-0">
        No reviews yet.
      </p>
    );
  }

  return (
    <div className="mt-2">
      <div className="d-flex align-items-center gap-2">
        <span className="text-warning">
          {"★".repeat(Math.round(ratingData.averageRating))}
          {"☆".repeat(5 - Math.round(ratingData.averageRating))}
        </span>

        <strong>
          {ratingData.averageRating.toFixed(1)}/5
        </strong>

        <span className="text-muted small">
          ({ratingData.totalReviews} reviews)
        </span>
      </div>

      <div className="mt-2">
        {ratingData.ratings.map((rating) => (
          <div key={rating._id} className="border-top pt-2 mt-2">
            <div className="d-flex justify-content-between">
              <strong className="small">
                {rating.reviewer?.name || "Anonymous"}
              </strong>

              <span className="text-warning small">
                {"★".repeat(rating.score)}
                {"☆".repeat(5 - rating.score)}
              </span>
            </div>

            {rating.comment && (
              <p className="text-muted small mb-0">
                {rating.comment}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default RatingDisplay;
