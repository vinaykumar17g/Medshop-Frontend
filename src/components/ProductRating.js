import React, { useState, useEffect } from "react";
import axios from "axios";

const API_URL =
  process.env.REACT_APP_API_URL ||
  "https://medshop-backend-w6ny.vercel.app/api";

function ProductRating({ productId, orderId, productName, onRatingSubmit }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [existingReview, setExistingReview] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchExistingReview();
  }, [productId, orderId]);

  async function fetchExistingReview() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await axios.get(`${API_URL}/reviews/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const review = res.data.find(
        (r) => r.productId._id === productId && r.orderId._id === orderId,
      );

      if (review) {
        setExistingReview(review);
        setRating(review.rating);
        setComment(review.comment || "");
      }
    } catch (e) {
      console.error("Failed to fetch review:", e);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (rating === 0) {
      alert("Please select a rating");
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem("token");

      if (existingReview) {
        // Update existing review
        await axios.patch(
          `${API_URL}/reviews/${existingReview._id}`,
          { rating, comment },
          { headers: { Authorization: `Bearer ${token}` } },
        );
      } else {
        // Create new review
        await axios.post(
          `${API_URL}/reviews`,
          { productId, orderId, rating, comment },
          { headers: { Authorization: `Bearer ${token}` } },
        );
      }

      if (onRatingSubmit) onRatingSubmit();
      await fetchExistingReview();
      setShowForm(false);
      alert("Rating submitted successfully!");
    } catch (e) {
      console.error("Failed to submit rating:", e);
      alert(e.response?.data?.error || "Failed to submit rating");
    } finally {
      setSubmitting(false);
    }
  }

  if (existingReview && !showForm) {
    return (
      <div className="product-rating-display">
        <div className="rating-stars-display">
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              className={`star ${star <= existingReview.rating ? "filled" : ""}`}
            >
              ★
            </span>
          ))}
        </div>
        {existingReview.comment && (
          <div className="rating-comment">{existingReview.comment}</div>
        )}
        <button className="btn-edit-rating" onClick={() => setShowForm(true)}>
          Edit Rating
        </button>
      </div>
    );
  }

  return (
    <div className="product-rating-form">
      <h4>Rate {productName}</h4>
      <form onSubmit={handleSubmit}>
        <div className="rating-input">
          <label>Rating *</label>
          <div className="star-rating">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={`star-btn ${star <= (hoverRating || rating) ? "filled" : ""}`}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
              >
                ★
              </button>
            ))}
          </div>
          {rating > 0 && (
            <span className="rating-value-text">
              {rating === 1 && "Poor"}
              {rating === 2 && "Fair"}
              {rating === 3 && "Good"}
              {rating === 4 && "Very Good"}
              {rating === 5 && "Excellent"}
            </span>
          )}
        </div>

        <div className="form-group">
          <label>Comment (Optional)</label>
          <textarea
            className="input"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows="3"
            placeholder="Share your experience with this product..."
          />
        </div>

        <div className="rating-form-actions">
          {existingReview && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setShowForm(false);
                fetchExistingReview();
              }}
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || rating === 0}
          >
            {submitting
              ? "Submitting..."
              : existingReview
                ? "Update Rating"
                : "Submit Rating"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProductRating;
