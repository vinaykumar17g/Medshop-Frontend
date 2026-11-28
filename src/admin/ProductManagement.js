import React, { useState, useEffect } from "react";
import axios from "axios";
import "./AdminDashboard.css";

const API_URL =
  process.env.REACT_APP_API_URL ||
  "https://medshop-backend-w6ny.vercel.app/api";

function ProductManagement({ onUpdate }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    originalPrice: "",
    stock: "",
    category: "general",
    rating: "",
    reviewCount: "",
    salesCount: "",
    isLimitedDeal: false,
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  function showError(msg) {
    setError(msg);
    setTimeout(() => setError(null), 5000);
  }

  function showSuccess(msg) {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 5000);
  }

  async function fetchProducts() {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/products`);
      setProducts(res.data);
    } catch (e) {
      showError("Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  function handleEdit(product) {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || "",
      price: product.price.toString(),
      originalPrice: product.originalPrice
        ? product.originalPrice.toString()
        : "",
      stock: product.stock.toString(),
      category: product.category || "general",
      rating: product.rating ? product.rating.toString() : "",
      reviewCount: product.reviewCount ? product.reviewCount.toString() : "",
      salesCount: product.salesCount ? product.salesCount.toString() : "",
      isLimitedDeal: product.isLimitedDeal || false,
    });
    setShowForm(true);
  }

  function handleCancel() {
    setShowForm(false);
    setEditingProduct(null);
    setFormData({
      name: "",
      description: "",
      price: "",
      originalPrice: "",
      stock: "",
      category: "general",
      rating: "",
      reviewCount: "",
      salesCount: "",
      isLimitedDeal: false,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formData.name || !formData.price) {
      showError("Name and price are required");
      return;
    }

    try {
      setLoading(true);
      const productData = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        originalPrice: formData.originalPrice
          ? parseFloat(formData.originalPrice)
          : null,
        stock: parseInt(formData.stock) || 0,
        category: formData.category,
        rating: formData.rating ? parseFloat(formData.rating) : 0,
        reviewCount: formData.reviewCount ? parseInt(formData.reviewCount) : 0,
        salesCount: formData.salesCount ? parseInt(formData.salesCount) : 0,
        isLimitedDeal: formData.isLimitedDeal || false,
      };

      if (editingProduct) {
        await axios.patch(
          `${API_URL}/products/${editingProduct._id}`,
          productData,
        );
        showSuccess("Product updated successfully!");
        handleCancel();
        await fetchProducts();
        if (onUpdate) onUpdate();
      } else {
        await axios.post(`${API_URL}/products`, productData);
        showSuccess("Product created successfully!");
        handleCancel();
        await fetchProducts();
        if (onUpdate) onUpdate();
      }
    } catch (e) {
      showError(e.response?.data?.error || "Failed to save product");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(productId) {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      setLoading(true);
      await axios.delete(`${API_URL}/products/${productId}`);
      showSuccess("Product deleted successfully!");
      fetchProducts();
      if (onUpdate) onUpdate();
    } catch (e) {
      showError(e.response?.data?.error || "Failed to delete product");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="product-management">
      <div className="section-header">
        <h2>Product Management</h2>
        <button
          className="btn btn-primary"
          onClick={() => {
            handleCancel();
            setShowForm(true);
          }}
        >
          + Add New Product
        </button>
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

      {showForm && (
        <div className="product-form-card">
          <h3>{editingProduct ? "Edit Product" : "Add New Product"}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Product Name *</label>
              <input
                className="input"
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                className="input"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows="3"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Current Price (₹) *</label>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Original Price / M.R.P. (₹)</label>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.originalPrice}
                  onChange={(e) =>
                    setFormData({ ...formData, originalPrice: e.target.value })
                  }
                  placeholder="Leave empty if no discount"
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Stock *</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  value={formData.stock}
                  onChange={(e) =>
                    setFormData({ ...formData, stock: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select
                  className="input"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                >
                  <option value="general">General</option>
                  <option value="pain-relief">Pain Relief</option>
                  <option value="antibiotic">Antibiotic</option>
                  <option value="cough-cold">Cough & Cold</option>
                  <option value="vitamins">Vitamins</option>
                  <option value="digestive">Digestive</option>
                  <option value="first-aid">First Aid</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Rating (0-5)</label>
                <input
                  className="input"
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  value={formData.rating}
                  onChange={(e) =>
                    setFormData({ ...formData, rating: e.target.value })
                  }
                  placeholder="e.g., 4.0"
                />
              </div>
              <div className="form-group">
                <label>Review Count</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  value={formData.reviewCount}
                  onChange={(e) =>
                    setFormData({ ...formData, reviewCount: e.target.value })
                  }
                  placeholder="e.g., 6100"
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Sales Count (Past Month)</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  value={formData.salesCount}
                  onChange={(e) =>
                    setFormData({ ...formData, salesCount: e.target.value })
                  }
                  placeholder="e.g., 2000"
                />
              </div>
              <div className="form-group">
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    paddingTop: "1.75rem",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={formData.isLimitedDeal}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        isLimitedDeal: e.target.checked,
                      })
                    }
                  />
                  Limited Time Deal
                </label>
              </div>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleCancel}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading
                  ? "Saving..."
                  : editingProduct
                    ? "Update Product"
                    : "Create Product"}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading && products.length === 0 ? (
        <div className="loading">Loading products...</div>
      ) : (
        <div className="products-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Category</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id}>
                  <td>
                    <strong>{product.name}</strong>
                  </td>
                  <td>{product.description || "-"}</td>
                  <td>₹{product.price}</td>
                  <td>
                    <span
                      className={
                        product.stock <= 0
                          ? "stock-badge out-of-stock"
                          : product.stock < 10
                            ? "stock-badge low-stock"
                            : "stock-badge"
                      }
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td>
                    <span className="category-badge">{product.category}</span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="btn-icon"
                        onClick={() => handleEdit(product)}
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        className="btn-icon btn-icon-danger"
                        onClick={() => handleDelete(product._id)}
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ProductManagement;
