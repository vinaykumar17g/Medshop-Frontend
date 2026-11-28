import React, { useState, useEffect } from "react";
import axios from "axios";
import "./AdminDashboard.css";

const API_URL =
  process.env.REACT_APP_API_URL ||
  "https://medshop-backend-w6ny.vercel.app/api";

function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [editingOrder, setEditingOrder] = useState(null);
  const [editForm, setEditForm] = useState({
    status: "",
    note: "",
    trackingNumber: "",
    estimatedDeliveryDate: "",
  });

  useEffect(() => {
    fetchOrders();
  }, []);

  function showError(msg) {
    setError(msg);
    setTimeout(() => setError(null), 5000);
  }

  function showSuccess(msg) {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 5000);
  }

  async function fetchOrders() {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/orders`);
      setOrders(res.data);
    } catch (e) {
      showError("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }

  function openEditModal(order) {
    setEditingOrder(order);
    setEditForm({
      status: order.deliveryStatus || "pending",
      note: "",
      trackingNumber: order.trackingNumber || "",
      estimatedDeliveryDate: order.estimatedDeliveryDate
        ? new Date(order.estimatedDeliveryDate).toISOString().split("T")[0]
        : "",
    });
  }

  function closeEditModal() {
    setEditingOrder(null);
    setEditForm({
      status: "",
      note: "",
      trackingNumber: "",
      estimatedDeliveryDate: "",
    });
  }

  async function updateOrderStatus() {
    if (!editingOrder) return;

    try {
      setLoading(true);
      await axios.patch(`${API_URL}/orders/${editingOrder._id}/status`, {
        status: editForm.status,
        note: editForm.note,
        trackingNumber: editForm.trackingNumber,
        estimatedDeliveryDate: editForm.estimatedDeliveryDate,
      });
      showSuccess("Order status updated successfully!");
      closeEditModal();
      fetchOrders();
    } catch (e) {
      showError(e.response?.data?.error || "Failed to update order status");
    } finally {
      setLoading(false);
    }
  }

  const filteredOrders =
    filterStatus === "all"
      ? orders
      : orders.filter((o) => o.deliveryStatus === filterStatus);

  const statusOptions = [
    { value: "all", label: "All Orders" },
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "processing", label: "Processing" },
    { value: "shipped", label: "Shipped" },
    { value: "out_for_delivery", label: "Out for Delivery" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
  ];

  const statusLabels = {
    pending: "Pending",
    confirmed: "Confirmed",
    processing: "Processing",
    shipped: "Shipped",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };

  return (
    <div className="order-management">
      <div className="section-header">
        <h2>Order Management</h2>
        <div className="filter-group">
          <label>Filter by Status:</label>
          <select
            className="input"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{ width: "auto", minWidth: "150px" }}
          >
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <span>✓ {success}</span>
          <button onClick={() => setSuccess(null)}>×</button>
        </div>
      )}

      {loading && orders.length === 0 ? (
        <div className="loading">Loading orders...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="empty-state">No orders found</div>
      ) : (
        <div className="orders-table">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Date</th>
                <th>Items</th>
                <th>Address</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order._id}>
                  <td>
                    <code className="order-id">#{order._id.slice(-8)}</code>
                  </td>
                  <td>
                    {new Date(order.createdAt).toLocaleDateString()}
                    <br />
                    <small style={{ color: "#6b7280" }}>
                      {new Date(order.createdAt).toLocaleTimeString()}
                    </small>
                  </td>
                  <td>
                    <div className="order-items-list">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="order-item-row">
                          {item.name} × {item.qty} — ₹{item.price * item.qty}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td>
                    {order.shippingAddress ? (
                      <div className="address-cell">
                        <div>
                          <strong>{order.shippingAddress.fullName}</strong>
                        </div>
                        <div>{order.shippingAddress.phone}</div>
                        <div>
                          {order.shippingAddress.city},{" "}
                          {order.shippingAddress.state}
                        </div>
                        <div>{order.shippingAddress.pincode}</div>
                      </div>
                    ) : (
                      <span style={{ color: "#9ca3af" }}>No address</span>
                    )}
                  </td>
                  <td>
                    <strong>₹{order.total}</strong>
                  </td>
                  <td>
                    {order.paymentStatus ? (
                      <span
                        className={`status-badge ${
                          order.paymentStatus === "paid"
                            ? "status-delivered"
                            : order.paymentStatus === "failed"
                              ? "status-pending"
                              : ""
                        }`}
                      >
                        {order.paymentStatus === "paid"
                          ? "✓ Paid"
                          : order.paymentStatus}
                      </span>
                    ) : (
                      <span className="status-badge status-pending">
                        Pending
                      </span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`status-badge status-${order.deliveryStatus}`}
                    >
                      {statusLabels[order.deliveryStatus] ||
                        order.deliveryStatus}
                    </span>
                    {order.trackingNumber && (
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: "#6b7280",
                          marginTop: "0.25rem",
                        }}
                      >
                        Track: {order.trackingNumber}
                      </div>
                    )}
                  </td>
                  <td>
                    <button
                      className="btn btn-outline"
                      onClick={() => openEditModal(order)}
                      style={{ fontSize: "0.875rem", padding: "0.5rem 1rem" }}
                    >
                      Update Status
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="orders-summary">
        <div className="summary-card">
          <div className="summary-label">Total Orders</div>
          <div className="summary-value">{orders.length}</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Total Revenue</div>
          <div className="summary-value">
            ₹{orders.reduce((sum, o) => sum + o.total, 0)}
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Pending</div>
          <div className="summary-value">
            {
              orders.filter(
                (o) =>
                  o.deliveryStatus === "pending" ||
                  o.deliveryStatus === "confirmed",
              ).length
            }
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-label">In Transit</div>
          <div className="summary-value">
            {
              orders.filter(
                (o) =>
                  o.deliveryStatus === "shipped" ||
                  o.deliveryStatus === "out_for_delivery",
              ).length
            }
          </div>
        </div>
      </div>

      {/* Edit Order Status Modal */}
      {editingOrder && (
        <div className="modal-overlay" onClick={closeEditModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Update Delivery Status</h2>
              <button className="modal-close" onClick={closeEditModal}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Order ID</label>
                <input
                  className="input"
                  type="text"
                  value={editingOrder._id.slice(-8)}
                  disabled
                />
              </div>
              <div className="form-group">
                <label>Delivery Status *</label>
                <select
                  className="input"
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({ ...editForm, status: e.target.value })
                  }
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="form-group">
                <label>Tracking Number</label>
                <input
                  className="input"
                  type="text"
                  placeholder="Enter tracking number (optional)"
                  value={editForm.trackingNumber}
                  onChange={(e) =>
                    setEditForm({ ...editForm, trackingNumber: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Estimated Delivery Date</label>
                <input
                  className="input"
                  type="date"
                  value={editForm.estimatedDeliveryDate}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      estimatedDeliveryDate: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-group">
                <label>Note (Optional)</label>
                <textarea
                  className="input"
                  rows="3"
                  placeholder="Add a note about this status update"
                  value={editForm.note}
                  onChange={(e) =>
                    setEditForm({ ...editForm, note: e.target.value })
                  }
                />
              </div>
              <div className="form-actions">
                <button
                  className="btn btn-outline"
                  onClick={closeEditModal}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={updateOrderStatus}
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update Status"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderManagement;
