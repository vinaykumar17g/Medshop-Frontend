import React, { useState, useEffect } from "react";
import axios from "axios";
import "./AdminDashboard.css";

const API_URL =
  process.env.REACT_APP_API_URL ||
  "https://medshop-backend-w6ny.vercel.app/api";

function OfferManagement() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [editingOffer, setEditingOffer] = useState(null);
  const [offerForm, setOfferForm] = useState({
    title: "",
    description: "",
    discountType: "percentage",
    discountValue: 0,
    minPurchase: 0,
    maxDiscount: null,
    applicableProducts: [],
    applicableCategories: [],
    giftCardAmount: 0,
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    image: "",
    code: "",
    usageLimit: null,
  });
  useEffect(() => {
    fetchOffers();
  }, []);

  async function fetchOffers() {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/offers/all`);
      setOffers(res.data);
    } catch (e) {
      console.error("Failed to fetch offers", e);
      alert("Failed to fetch offers. Make sure you're logged in as admin.");
    } finally {
      setLoading(false);
    }
  }

  async function createOffer() {
    try {
      setLoading(true);
      if (editingOffer) {
        await axios.patch(`${API_URL}/offers/${editingOffer._id}`, offerForm);
        showSuccess("Offer updated successfully");
      } else {
        await axios.post(`${API_URL}/offers`, offerForm);
        showSuccess("Offer created successfully");
      }
      setShowOfferForm(false);
      setEditingOffer(null);
      resetOfferForm();
      fetchOffers();
    } catch (e) {
      alert(e.response?.data?.error || "Failed to save offer");
    } finally {
      setLoading(false);
    }
  }

  async function deleteOffer(id) {
    if (!window.confirm("Are you sure you want to delete this offer?")) return;
    try {
      await axios.delete(`${API_URL}/offers/${id}`);
      fetchOffers();
    } catch (e) {
      alert("Failed to delete offer");
    }
  }

  function resetOfferForm() {
    setOfferForm({
      title: "",
      description: "",
      discountType: "percentage",
      discountValue: 0,
      minPurchase: 0,
      maxDiscount: null,
      applicableProducts: [],
      applicableCategories: [],
      giftCardAmount: 0,
      startDate: new Date().toISOString().split("T")[0],
      endDate: "",
      image: "",
      code: "",
      usageLimit: null,
    });
  }

  function editOffer(offer) {
    setEditingOffer(offer);
    setOfferForm({
      title: offer.title,
      description: offer.description,
      discountType: offer.discountType,
      discountValue: offer.discountValue,
      minPurchase: offer.minPurchase || 0,
      maxDiscount: offer.maxDiscount || null,
      applicableProducts: offer.applicableProducts || [],
      applicableCategories: offer.applicableCategories || [],
      giftCardAmount: offer.giftCardAmount || 0,
      startDate: new Date(offer.startDate).toISOString().split("T")[0],
      endDate: new Date(offer.endDate).toISOString().split("T")[0],
      image: offer.image || "",
      code: offer.code || "",
      usageLimit: offer.usageLimit || null,
    });
    setShowOfferForm(true);
  }

  function showSuccess(msg) {
    alert(msg);
  }

  // Ensure arrays are always defined (safety check)
  const safeOffers = Array.isArray(offers) ? offers : [];

  return (
    <div className="offers-management-container">
      <div className="section-header">
        <div>
          <h2>🎁 Offers Management</h2>
          <p className="section-subtitle">
            Manage promotional offers and discount codes for your store
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-primary btn-icon"
            onClick={() => {
              setEditingOffer(null);
              resetOfferForm();
              setShowOfferForm(true);
            }}
          >
            <span>✨</span> Create Offer
          </button>
        </div>
      </div>

      {/* Offers List */}
      <div className="offers-card">
        <div className="section-header">
          <div className="header-content-with-icon">
            <div className="header-icon-wrapper">
              <span className="header-icon">🏷️</span>
            </div>
            <div>
              <h3 className="card-title">All Offers</h3>
              <p className="card-subtitle">
                {safeOffers.length} offer{safeOffers.length !== 1 ? "s" : ""} •{" "}
                {
                  safeOffers.filter(
                    (o) =>
                      o &&
                      o.isActive &&
                      o.endDate &&
                      new Date(o.endDate) >= new Date(),
                  ).length
                }{" "}
                active
              </p>
            </div>
          </div>
          <div className="header-actions">
            <button
              className="btn btn-primary btn-icon"
              onClick={() => {
                setEditingOffer(null);
                resetOfferForm();
                setShowOfferForm(true);
              }}
            >
              <span>➕</span>
              <span>Create Offer</span>
            </button>
          </div>
        </div>
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading offers...</p>
          </div>
        ) : safeOffers.length === 0 ? (
          <div className="empty-state-card">
            <div className="empty-icon">🎁</div>
            <h4>No offers yet</h4>
            <p>Create your first promotional offer to attract customers!</p>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingOffer(null);
                resetOfferForm();
                setShowOfferForm(true);
              }}
            >
              Create Your First Offer
            </button>
          </div>
        ) : (
          <div className="offers-grid-view">
            {safeOffers.map((offer) => {
              if (!offer || !offer._id) return null;
              const isActive =
                offer.isActive &&
                offer.startDate &&
                offer.endDate &&
                new Date(offer.startDate) <= new Date() &&
                new Date(offer.endDate) >= new Date();
              return (
                <div
                  key={offer._id}
                  className={`offer-card-admin ${!isActive ? "inactive" : ""}`}
                >
                  <div className="offer-card-header">
                    <div className="offer-badge-large">
                      {offer.discountType === "percentage" && (
                        <span className="discount-percentage">
                          {offer.discountValue || 0}%
                        </span>
                      )}
                      {offer.discountType === "fixed" && (
                        <span className="discount-fixed">
                          ₹{offer.discountValue || 0}
                        </span>
                      )}
                      {offer.discountType === "giftcard" && (
                        <span className="discount-giftcard">
                          🎫 ₹{offer.giftCardAmount || 0}
                        </span>
                      )}
                      {offer.discountType === "buy-one-get-one" && (
                        <span className="discount-bogo">BOGO</span>
                      )}
                    </div>
                    <div
                      className={`status-badge ${isActive ? "active" : "inactive"}`}
                    >
                      {isActive ? "✓ Active" : "✗ Inactive"}
                    </div>
                  </div>
                  <div className="offer-card-body">
                    <h4 className="offer-title-admin">
                      {offer.title || "Untitled Offer"}
                    </h4>
                    {offer.description && (
                      <p className="offer-desc-admin">{offer.description}</p>
                    )}
                    <div className="offer-details">
                      <div className="detail-item">
                        <span className="detail-label">Type:</span>
                        <span className="detail-value">
                          {offer.discountType || "N/A"}
                        </span>
                      </div>
                      {offer.code && (
                        <div className="detail-item">
                          <span className="detail-label">Code:</span>
                          <code className="promo-code-display">
                            {offer.code}
                          </code>
                        </div>
                      )}
                      <div className="detail-item">
                        <span className="detail-label">Valid Till:</span>
                        <span className="detail-value">
                          {offer.endDate
                            ? new Date(offer.endDate).toLocaleDateString()
                            : "N/A"}
                        </span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Usage:</span>
                        <span className="detail-value">
                          {offer.usageLimit
                            ? `${offer.usageCount || 0} / ${offer.usageLimit}`
                            : offer.usageCount || 0}
                        </span>
                      </div>
                      {(offer.minPurchase || 0) > 0 && (
                        <div className="detail-item">
                          <span className="detail-label">Min. Purchase:</span>
                          <span className="detail-value">
                            ₹{offer.minPurchase}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="offer-card-footer">
                    <button
                      className="btn btn-sm btn-edit"
                      onClick={() => editOffer(offer)}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      className="btn btn-sm btn-delete"
                      onClick={() => deleteOffer(offer._id)}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Offer Form Modal */}
      {showOfferForm && (
        <div className="modal-overlay" onClick={() => setShowOfferForm(false)}>
          <div
            className="modal modal-large modal-enhanced"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header-enhanced">
              <div>
                <h2>
                  {editingOffer ? "✏️ Edit Offer" : "✨ Create New Offer"}
                </h2>
                <p className="modal-subtitle">
                  {editingOffer
                    ? "Update offer details"
                    : "Create a promotional offer to attract customers"}
                </p>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowOfferForm(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Title *</label>
                <input
                  className="input"
                  value={offerForm.title}
                  onChange={(e) =>
                    setOfferForm({ ...offerForm, title: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Description *</label>
                <textarea
                  className="input"
                  value={offerForm.description}
                  onChange={(e) =>
                    setOfferForm({ ...offerForm, description: e.target.value })
                  }
                  rows="3"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Discount Type *</label>
                  <select
                    className="input"
                    value={offerForm.discountType}
                    onChange={(e) =>
                      setOfferForm({
                        ...offerForm,
                        discountType: e.target.value,
                      })
                    }
                  >
                    <option value="percentage">Percentage</option>
                    <option value="fixed">Fixed Amount</option>
                    <option value="giftcard">Gift Card</option>
                    <option value="buy-one-get-one">Buy One Get One</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>
                    {offerForm.discountType === "percentage"
                      ? "Discount % *"
                      : offerForm.discountType === "giftcard"
                        ? "Gift Card Amount *"
                        : "Discount Amount *"}
                  </label>
                  <input
                    className="input"
                    type="number"
                    value={offerForm.discountValue}
                    onChange={(e) =>
                      setOfferForm({
                        ...offerForm,
                        discountValue: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Min. Purchase (₹)</label>
                  <input
                    className="input"
                    type="number"
                    value={offerForm.minPurchase}
                    onChange={(e) =>
                      setOfferForm({
                        ...offerForm,
                        minPurchase: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                {offerForm.discountType === "percentage" && (
                  <div className="form-group">
                    <label>Max Discount (₹)</label>
                    <input
                      className="input"
                      type="number"
                      value={offerForm.maxDiscount || ""}
                      onChange={(e) =>
                        setOfferForm({
                          ...offerForm,
                          maxDiscount: e.target.value
                            ? parseFloat(e.target.value)
                            : null,
                        })
                      }
                    />
                  </div>
                )}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Start Date</label>
                  <input
                    className="input"
                    type="date"
                    value={offerForm.startDate}
                    onChange={(e) =>
                      setOfferForm({ ...offerForm, startDate: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label>End Date *</label>
                  <input
                    className="input"
                    type="date"
                    value={offerForm.endDate}
                    onChange={(e) =>
                      setOfferForm({ ...offerForm, endDate: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Promo Code (Optional)</label>
                <input
                  className="input"
                  value={offerForm.code}
                  onChange={(e) =>
                    setOfferForm({
                      ...offerForm,
                      code: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="Leave empty for auto-generate"
                />
              </div>
              <div className="form-group">
                <label>Usage Limit (Optional)</label>
                <input
                  className="input"
                  type="number"
                  value={offerForm.usageLimit || ""}
                  onChange={(e) =>
                    setOfferForm({
                      ...offerForm,
                      usageLimit: e.target.value
                        ? parseInt(e.target.value)
                        : null,
                    })
                  }
                  placeholder="Leave empty for unlimited"
                />
              </div>
              <div className="form-actions">
                <button
                  className="btn btn-outline"
                  onClick={() => setShowOfferForm(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={createOffer}
                  disabled={loading}
                >
                  {loading ? "Saving..." : editingOffer ? "Update" : "Create"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OfferManagement;
