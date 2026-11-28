import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import ProductRating from "./components/ProductRating";
import "./App.css";

const API_URL =
  process.env.REACT_APP_API_URL ||
  "https://medshop-backend-w6ny.vercel.app/api";

function App() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [authUser, setAuthUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login"); // 'login' or 'register'
  const [showAdmin, setShowAdmin] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [showCartDropdown, setShowCartDropdown] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState(null);
  const [offers, setOffers] = useState([]);
  const [appliedOffer, setAppliedOffer] = useState(null);
  const [promoCode, setPromoCode] = useState("");
  const [isDarkTheme, setIsDarkTheme] = useState(() => {
    const savedTheme = localStorage.getItem("websiteTheme");
    return savedTheme ? savedTheme === "dark" : false;
  });
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [shippingAddress, setShippingAddress] = useState({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
  });

  // Apply theme
  useEffect(() => {
    if (isDarkTheme) {
      document.documentElement.setAttribute("data-theme", "dark");
      document.body.classList.add("dark-theme");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
      document.body.classList.remove("dark-theme");
    }
    localStorage.setItem("websiteTheme", isDarkTheme ? "dark" : "light");
  }, [isDarkTheme]);

  const toggleTheme = () => {
    setIsDarkTheme(!isDarkTheme);
  };

  // Fetch user info on mount if token exists
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      fetchUserInfo();
    } else {
      delete axios.defaults.headers.common["Authorization"];
    }
    fetchProducts();
    fetchOffers();
  }, [token]);

  // Filter products based on search
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredProducts(products);
    } else {
      const filtered = products.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.description &&
            p.description.toLowerCase().includes(searchQuery.toLowerCase())),
      );
      setFilteredProducts(filtered);
    }
  }, [searchQuery, products]);

  useEffect(() => {
    if (token) fetchOrders();
  }, [token]);

  async function fetchUserInfo() {
    try {
      const res = await axios.get(`${API_URL}/auth/me`);
      setAuthUser(res.data);
    } catch (e) {
      console.error("Failed to fetch user info", e);
      // If token is invalid, clear it
      if (e.response?.status === 401) {
        logout();
      }
    }
  }

  async function fetchProducts() {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/products`);
      setProducts(res.data);
      setFilteredProducts(res.data);
    } catch (e) {
      showError("Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  async function fetchOrders() {
    try {
      const res = await axios.get(`${API_URL}/orders`);
      setOrders(res.data);
    } catch (e) {
      // Silent fail for orders
    }
  }

  async function fetchOffers() {
    try {
      const res = await axios.get(`${API_URL}/offers`);
      setOffers(res.data);
    } catch (e) {
      console.error("Failed to fetch offers", e);
    }
  }

  async function applyPromoCode(code = null) {
    const codeToApply = code || promoCode;
    // Ensure codeToApply is a string
    const codeString = String(codeToApply || "").trim();
    if (!codeString) {
      showError("Please enter a promo code");
      return;
    }
    try {
      // Ensure code is uppercase and trimmed
      const cleanCode = codeString.toUpperCase().trim();
      const res = await axios.get(
        `${API_URL}/offers/code/${encodeURIComponent(cleanCode)}`,
      );
      setAppliedOffer(res.data);
      showSuccess(`Promo code "${cleanCode}" applied successfully!`);
      setPromoCode("");
    } catch (e) {
      const errorMsg =
        e.response?.data?.error || "Invalid or expired promo code";
      showError(errorMsg);
      console.error("Promo code error:", e.response?.data || e.message);
    }
  }

  function removeOffer() {
    setAppliedOffer(null);
    showSuccess("Offer removed");
  }

  function calculateDiscount(total) {
    let discount = 0;
    if (appliedOffer && total >= (appliedOffer.minPurchase || 0)) {
      if (appliedOffer.discountType === "percentage") {
        discount = (total * appliedOffer.discountValue) / 100;
        if (appliedOffer.maxDiscount) {
          discount = Math.min(discount, appliedOffer.maxDiscount);
        }
      } else if (appliedOffer.discountType === "fixed") {
        discount = appliedOffer.discountValue;
      }
    }
    return Math.min(discount, total);
  }

  function calculateFinalTotal() {
    const cartTotal = getCartTotal();
    const discount = calculateDiscount(cartTotal);
    return Math.max(0, cartTotal - discount);
  }

  // Check if there are any active offers
  function hasActiveOffers() {
    if (!offers || offers.length === 0) return false;
    const now = new Date();
    return offers.some((offer) => {
      if (!offer || !offer.isActive) return false;
      const startDate = offer.startDate ? new Date(offer.startDate) : null;
      const endDate = offer.endDate ? new Date(offer.endDate) : null;
      if (!startDate || !endDate) return false;
      return startDate <= now && endDate >= now;
    });
  }

  // Get only active offers for display
  function getActiveOffers() {
    if (!offers || offers.length === 0) return [];
    const now = new Date();
    return offers.filter((offer) => {
      if (!offer || !offer.isActive) return false;
      const startDate = offer.startDate ? new Date(offer.startDate) : null;
      const endDate = offer.endDate ? new Date(offer.endDate) : null;
      if (!startDate || !endDate) return false;
      return startDate <= now && endDate >= now;
    });
  }

  function showError(msg) {
    setError(msg);
    setTimeout(() => setError(null), 5000);
  }

  function showSuccess(msg) {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 5000);
  }

  function addToCart(p) {
    if (p.stock <= 0) {
      showError("Product is out of stock");
      return;
    }
    setCart((c) => {
      const found = c.find((i) => i.productId === p._id);
      if (found) {
        if (found.qty >= p.stock) {
          showError("Cannot add more. Stock limited");
          return c;
        }
        return c.map((i) =>
          i.productId === p._id ? { ...i, qty: i.qty + 1 } : i,
        );
      }
      return [...c, { productId: p._id, name: p.name, price: p.price, qty: 1 }];
    });
    showSuccess("Added to cart");
  }

  function removeFromCart(productId) {
    setCart((c) => c.filter((i) => i.productId !== productId));
  }

  function updateCartQuantity(productId, newQty) {
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }
    const product = products.find((p) => p._id === productId);
    if (product && newQty > product.stock) {
      showError("Quantity exceeds available stock");
      return;
    }
    setCart((c) =>
      c.map((i) => (i.productId === productId ? { ...i, qty: newQty } : i)),
    );
  }

  function getCartTotal() {
    return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function openCheckout() {
    if (!token) {
      showError("Please login to checkout");
      setShowAuth(true);
      setAuthMode("login");
      return;
    }
    if (!cart.length) {
      showError("Cart is empty");
      return;
    }
    // Pre-fill name from user if available
    if (authUser?.name) {
      setShippingAddress((prev) => ({ ...prev, fullName: authUser.name }));
    }
    setShowCheckout(true);
  }

  async function checkout() {
    // Validate address fields
    if (
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.addressLine1 ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.pincode
    ) {
      showError("Please fill all required address fields");
      return;
    }

    // Validate phone number
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(shippingAddress.phone)) {
      showError("Please enter a valid 10-digit phone number");
      return;
    }

    // Validate pincode
    const pincodeRegex = /^\d{6}$/;
    if (!pincodeRegex.test(shippingAddress.pincode)) {
      showError("Please enter a valid 6-digit pincode");
      return;
    }

    try {
      setLoading(true);

      // Calculate final total with discounts
      const finalTotal = calculateFinalTotal();

      // Step 1: Create payment order
      const paymentRes = await axios.post(`${API_URL}/orders/create-payment`, {
        items: cart,
        shippingAddress: shippingAddress,
        appliedOffer: appliedOffer?._id || null,
        discount: calculateDiscount(getCartTotal()),
        finalTotal: finalTotal,
      });

      const { orderId, amount, currency, keyId, orderData, testMode } =
        paymentRes.data;

      // If test mode (Razorpay not configured), create order directly
      if (testMode) {
        try {
          setLoading(true);
          const verifyRes = await axios.post(
            `${API_URL}/orders/verify-payment`,
            {
              razorpay_order_id: orderId,
              razorpay_payment_id: `test_payment_${Date.now()}`,
              razorpay_signature: "test_signature",
              orderData: {
                ...orderData,
                appliedOffer: appliedOffer?._id || null,
                discount: calculateDiscount(getCartTotal()),
              },
              testMode: true,
            },
          );

          if (verifyRes.data.success) {
            showSuccess(
              `Order placed successfully! Order ID: ${verifyRes.data.order._id.slice(
                -8,
              )} (Test Mode)`,
            );
            // Show invoice after order confirmation
            setSelectedOrderForInvoice(verifyRes.data.order);
            setShowInvoice(true);
            setCart([]);
            setShowCheckout(false);
            setAppliedOffer(null);
            setPromoCode("");
            setShippingAddress({
              fullName: "",
              phone: "",
              addressLine1: "",
              addressLine2: "",
              city: "",
              state: "",
              pincode: "",
              country: "India",
            });
            fetchOrders();
            if (token) fetchGiftCards();
          }
        } catch (e) {
          showError(e.response?.data?.error || "Order creation failed");
        } finally {
          setLoading(false);
        }
        return;
      }

      // Step 2: Wait for Razorpay script to load (if not already loaded)
      let retries = 0;
      const maxRetries = 10;
      while (!window.Razorpay && retries < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        retries++;
      }

      // Check if Razorpay is loaded
      if (!window.Razorpay) {
        showError(
          "Payment gateway not loaded. Please check your internet connection and refresh the page.",
        );
        setLoading(false);
        return;
      }

      // Step 3: Initialize Razorpay checkout
      const options = {
        key: keyId,
        amount: amount,
        currency: currency,
        name: "MedShop",
        description: "Order Payment",
        order_id: orderId,
        handler: async function (response) {
          // Payment successful - verify payment
          try {
            setLoading(true);
            const verifyRes = await axios.post(
              `${API_URL}/orders/verify-payment`,
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderData: {
                  ...orderData,
                  appliedOffer: appliedOffer?._id || null,
                  discount: calculateDiscount(getCartTotal()),
                },
              },
            );

            if (verifyRes.data.success) {
              showSuccess(
                `Payment successful! Order ID: ${verifyRes.data.order._id.slice(
                  -8,
                )}`,
              );
              // Show invoice after order confirmation
              setSelectedOrderForInvoice(verifyRes.data.order);
              setShowInvoice(true);
              setCart([]);
              setShowCheckout(false);
              setAppliedOffer(null);
              setPromoCode("");
              setShippingAddress({
                fullName: "",
                phone: "",
                addressLine1: "",
                addressLine2: "",
                city: "",
                state: "",
                pincode: "",
                country: "India",
              });
              fetchOrders();
            }
          } catch (e) {
            showError(e.response?.data?.error || "Payment verification failed");
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: shippingAddress.fullName,
          email: authUser?.email || "",
          contact: shippingAddress.phone,
        },
        notes: {
          address: `${shippingAddress.addressLine1}, ${shippingAddress.city}, ${shippingAddress.state} - ${shippingAddress.pincode}`,
        },
        theme: {
          color: "#2563eb",
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
            showError("Payment cancelled");
          },
        },
      };

      const razorpayInstance = new window.Razorpay(options);

      razorpayInstance.on("payment.failed", function (response) {
        showError(
          `Payment failed: ${response.error?.description || "Unknown error"}`,
        );
        setLoading(false);
      });

      razorpayInstance.open();
      setLoading(false);
    } catch (e) {
      console.error("Payment initialization error:", e);
      const errorMessage =
        e.response?.data?.error ||
        e.message ||
        "Payment initialization failed. Please try again.";
      showError(errorMessage);
      setLoading(false);
    }
  }

  async function register() {
    if (!authForm.name || !authForm.email || !authForm.password) {
      showError("Please fill all fields");
      return;
    }
    if (authForm.password.length < 6) {
      showError("Password must be at least 6 characters");
      return;
    }
    try {
      setLoading(true);
      const res = await axios.post(`${API_URL}/auth/register`, authForm);
      const { token: t, user } = res.data;
      localStorage.setItem("token", t);
      setToken(t);
      setAuthUser(user);
      setAuthForm({ name: "", email: "", password: "" });
      setShowAuth(false);

      showSuccess("Registration successful!");
    } catch (e) {
      showError(e.response?.data?.error || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  async function login() {
    if (!authForm.email || !authForm.password) {
      showError("Please fill all fields");
      return;
    }
    try {
      setLoading(true);
      const res = await axios.post(`${API_URL}/auth/login`, {
        email: authForm.email,
        password: authForm.password,
      });
      const { token: t, user } = res.data;
      localStorage.setItem("token", t);
      setToken(t);
      setAuthUser(user);
      setAuthForm({ name: "", email: "", password: "" });
      setShowAuth(false);
      showSuccess("Login successful!");
    } catch (e) {
      showError(e.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setAuthUser(null);
    setOrders([]);
    showSuccess("Logged out successfully");
  }

  function getDeliveryStatusLabel(status) {
    const labels = {
      pending: "Pending",
      confirmed: "Confirmed",
      processing: "Processing",
      shipped: "Shipped",
      out_for_delivery: "Out for Delivery",
      delivered: "Delivered",
      cancelled: "Cancelled",
    };
    return labels[status] || status;
  }

  async function cancelOrder(orderId, reason) {
    if (!window.confirm("Are you sure you want to cancel this order?")) {
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post(`${API_URL}/orders/${orderId}/cancel`, {
        reason: reason || "Cancelled by user",
      });

      if (res.data.success) {
        showSuccess(res.data.message || "Order cancelled successfully");
        fetchOrders();
        fetchProducts(); // Refresh products to show restored stock
      }
    } catch (e) {
      showError(e.response?.data?.error || "Failed to cancel order");
    } finally {
      setLoading(false);
    }
  }

  // Removed admin dashboard from here - now handled by routing

  return (
    <div className={`app ${isDarkTheme ? "dark-theme" : ""}`}>
      {/* Header */}
      <header className="header">
        <div className="container">
          <h1 className="logo">💊 MedShop</h1>
          <div className="header-actions">
            {/* Theme Toggle */}
            <button
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={
                isDarkTheme ? "Switch to Light Theme" : "Switch to Dark Theme"
              }
              aria-label="Toggle theme"
            >
              {isDarkTheme ? "☀️" : "🌙"}
            </button>
            {/* Cart Button */}
            <button
              className="cart-icon-btn"
              onClick={() => setShowCartDropdown(!showCartDropdown)}
              style={{
                position: "relative",
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "1.5rem",
                padding: "0.5rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              🛒
              {cart.length > 0 && (
                <span
                  className="cart-badge"
                  style={{
                    position: "absolute",
                    top: "0",
                    right: "0",
                    background: "#ef4444",
                    color: "white",
                    borderRadius: "50%",
                    width: "20px",
                    height: "20px",
                    fontSize: "0.75rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "bold",
                  }}
                >
                  {cart.length}
                </span>
              )}
            </button>

            {token ? (
              <div className="user-info">
                <span className="user-name">
                  {authUser?.name || authUser?.email || "User"}
                </span>
                {authUser?.role === "admin" && (
                  <>
                    <span className="badge admin-badge">Admin</span>
                    <button
                      className="btn btn-primary"
                      onClick={() => navigate("/admin/dashboard")}
                    >
                      Admin Panel
                    </button>
                  </>
                )}
                <button
                  className="btn btn-outline"
                  onClick={() => setShowOrders(true)}
                >
                  My Orders {orders.length > 0 && `(${orders.length})`}
                </button>
                <button className="btn btn-outline" onClick={logout}>
                  Logout
                </button>
              </div>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => {
                  setShowAuth(true);
                  setAuthMode("login");
                }}
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Cart Dropdown */}
      {showCartDropdown && (
        <div
          className="cart-dropdown-overlay"
          onClick={() => setShowCartDropdown(false)}
        >
          <div className="cart-dropdown" onClick={(e) => e.stopPropagation()}>
            <div className="cart-dropdown-header">
              <h3>Cart ({cart.length})</h3>
              <button
                className="cart-close-btn"
                onClick={() => setShowCartDropdown(false)}
              >
                ×
              </button>
            </div>
            <div className="cart-dropdown-body">
              {cart.length === 0 ? (
                <div className="empty-cart">Your cart is empty</div>
              ) : (
                <>
                  <div className="cart-items">
                    {cart.map((item) => {
                      const product = products.find(
                        (p) => p._id === item.productId,
                      );
                      return (
                        <div key={item.productId} className="cart-item">
                          <div className="cart-item-info">
                            <div className="cart-item-name">{item.name}</div>
                            <div className="cart-item-price">
                              ₹{item.price} × {item.qty} = ₹
                              {item.price * item.qty}
                            </div>
                          </div>
                          <div className="cart-item-actions">
                            <div className="quantity-controls">
                              <button
                                className="btn-qty"
                                onClick={() =>
                                  updateCartQuantity(
                                    item.productId,
                                    item.qty - 1,
                                  )
                                }
                              >
                                −
                              </button>
                              <span className="qty-value">{item.qty}</span>
                              <button
                                className="btn-qty"
                                onClick={() =>
                                  updateCartQuantity(
                                    item.productId,
                                    item.qty + 1,
                                  )
                                }
                                disabled={product && item.qty >= product.stock}
                              >
                                +
                              </button>
                            </div>
                            <button
                              className="btn-remove"
                              onClick={() => removeFromCart(item.productId)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="cart-total">
                    <div className="total-row">
                      <span>Total:</span>
                      <strong>₹{getCartTotal()}</strong>
                    </div>
                    <button
                      className="btn btn-primary btn-block"
                      onClick={() => {
                        setShowCartDropdown(false);
                        openCheckout();
                      }}
                      disabled={loading || !token}
                    >
                      Checkout
                    </button>
                    {!token && (
                      <p className="checkout-note">Please login to checkout</p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Orders Modal */}
      {showOrders && (
        <div className="modal-overlay" onClick={() => setShowOrders(false)}>
          <div
            className="modal modal-large"
            onClick={(e) => e.stopPropagation()}
            style={{ maxHeight: "90vh", overflowY: "auto" }}
          >
            <div className="modal-header">
              <h2>
                My Orders
                {authUser?.role === "admin" && (
                  <span
                    className="badge admin-badge"
                    style={{ marginLeft: "0.5rem" }}
                  >
                    Admin View
                  </span>
                )}
              </h2>
              <button
                className="modal-close"
                onClick={() => setShowOrders(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              {orders.length === 0 ? (
                <div className="empty-orders">No orders yet</div>
              ) : (
                <div className="orders-list">
                  {orders.map((order) => (
                    <div key={order._id} className="order-card">
                      <div className="order-header">
                        <div className="order-id">
                          Order #{order._id.slice(-8)}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: "0.5rem",
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            className={`status-badge status-${order.deliveryStatus}`}
                          >
                            {getDeliveryStatusLabel(order.deliveryStatus)}
                          </span>
                          {order.paymentStatus && (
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
                          )}
                        </div>
                      </div>
                      <div className="order-date">
                        <div>
                          {new Date(order.createdAt).toLocaleDateString()}
                        </div>
                        {order.estimatedDeliveryDate && (
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "#6b7280",
                              marginTop: "0.25rem",
                            }}
                          >
                            Est. Delivery:{" "}
                            {new Date(
                              order.estimatedDeliveryDate,
                            ).toLocaleDateString()}
                          </div>
                        )}
                        {order.trackingNumber && (
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "#2563eb",
                              marginTop: "0.25rem",
                              fontWeight: "500",
                            }}
                          >
                            📦 Track: {order.trackingNumber}
                          </div>
                        )}
                      </div>
                      <div className="order-items">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="order-item-with-rating">
                            <div className="order-item">
                              {item.name} × {item.qty} — ₹
                              {item.price * item.qty}
                            </div>
                            {/* Show rating option for delivered orders */}
                            {order.deliveryStatus === "delivered" && (
                              <div className="order-item-rating">
                                <ProductRating
                                  productId={item.productId}
                                  orderId={order._id}
                                  productName={item.name}
                                  onRatingSubmit={() => {
                                    fetchProducts(); // Refresh products to update ratings
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      {order.deliveryTimeline &&
                        order.deliveryTimeline.length > 0 && (
                          <div className="delivery-timeline">
                            <strong>Delivery Timeline:</strong>
                            <div className="timeline-items">
                              {order.deliveryTimeline.map((event, idx) => (
                                <div key={idx} className="timeline-item">
                                  <div className="timeline-dot"></div>
                                  <div className="timeline-content">
                                    <div className="timeline-status">
                                      {getDeliveryStatusLabel(event.status)}
                                    </div>
                                    <div className="timeline-date">
                                      {new Date(
                                        event.timestamp,
                                      ).toLocaleString()}
                                    </div>
                                    {event.note && (
                                      <div className="timeline-note">
                                        {event.note}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      {order.shippingAddress && (
                        <div className="order-address">
                          <strong>Delivery Address:</strong>
                          <div className="address-details">
                            {order.shippingAddress.fullName}
                            <br />
                            {order.shippingAddress.phone}
                            <br />
                            {order.shippingAddress.addressLine1}
                            {order.shippingAddress.addressLine2 && (
                              <>
                                <br />
                                {order.shippingAddress.addressLine2}
                              </>
                            )}
                            <br />
                            {order.shippingAddress.city},{" "}
                            {order.shippingAddress.state} -{" "}
                            {order.shippingAddress.pincode}
                            <br />
                            {order.shippingAddress.country}
                          </div>
                        </div>
                      )}
                      <div className="order-total">Total: ₹{order.total}</div>
                      <div
                        className="order-actions"
                        style={{
                          marginTop: "1rem",
                          paddingTop: "1rem",
                          borderTop: "1px solid #e5e7eb",
                          display: "flex",
                          gap: "0.5rem",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          className="btn btn-primary"
                          onClick={() => {
                            setSelectedOrderForInvoice(order);
                            setShowInvoice(true);
                          }}
                          style={{ flex: 1 }}
                        >
                          📄 View Invoice
                        </button>
                        {order.deliveryStatus !== "cancelled" &&
                          order.deliveryStatus !== "delivered" &&
                          order.paymentStatus === "paid" && (
                            <button
                              className="btn btn-outline"
                              onClick={() => {
                                const reason = window.prompt(
                                  "Please provide a reason for cancellation (optional):",
                                );
                                if (reason !== null) {
                                  cancelOrder(order._id, reason);
                                }
                              }}
                              disabled={loading}
                              style={{
                                flex: 1,
                                color: "#ef4444",
                                borderColor: "#ef4444",
                              }}
                            >
                              Cancel Order
                            </button>
                          )}
                      </div>
                      {order.deliveryStatus === "cancelled" &&
                        order.cancellationReason && (
                          <div
                            style={{
                              marginTop: "0.75rem",
                              padding: "0.75rem",
                              background: "#fee2e2",
                              borderRadius: "8px",
                              fontSize: "0.875rem",
                            }}
                          >
                            <strong>Cancellation Reason:</strong>{" "}
                            {order.cancellationReason}
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      {error && (
        <div className="toast toast-error">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}
      {success && (
        <div className="toast toast-success">
          <span>✓ {success}</span>
          <button onClick={() => setSuccess(null)}>×</button>
        </div>
      )}

      {/* Auth Modal */}
      {showAuth && (
        <div className="modal-overlay" onClick={() => setShowAuth(false)}>
          <div
            className="modal auth-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header auth-modal-header">
              <div className="auth-modal-icon">
                {authMode === "login" ? "🔐" : "✨"}
              </div>
              <div>
                <h2>
                  {authMode === "login" ? "Welcome Back" : "Create Account"}
                </h2>
                <p className="auth-modal-subtitle">
                  {authMode === "login"
                    ? "Login to your account to continue shopping"
                    : "Sign up to start shopping with us"}
                </p>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowAuth(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body auth-modal-body">
              {error && <div className="auth-error-message">⚠️ {error}</div>}
              {success && (
                <div className="auth-success-message">✓ {success}</div>
              )}
              <div className="auth-form">
                {authMode === "register" && (
                  <div className="form-group">
                    <label>Full Name</label>
                    <input
                      className="input"
                      placeholder="Enter your full name"
                      value={authForm.name}
                      onChange={(e) =>
                        setAuthForm((s) => ({ ...s, name: e.target.value }))
                      }
                    />
                  </div>
                )}
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    className="input"
                    type="email"
                    placeholder="Enter your email"
                    value={authForm.email}
                    onChange={(e) =>
                      setAuthForm((s) => ({ ...s, email: e.target.value }))
                    }
                  />
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <input
                    className="input"
                    type="password"
                    placeholder="Enter your password"
                    value={authForm.password}
                    onChange={(e) =>
                      setAuthForm((s) => ({ ...s, password: e.target.value }))
                    }
                  />
                </div>
                <button
                  className="btn btn-primary btn-block auth-submit-btn"
                  onClick={authMode === "login" ? login : register}
                  disabled={loading}
                >
                  {loading
                    ? "Loading..."
                    : authMode === "login"
                      ? "Login"
                      : "Create Account"}
                </button>
                <div className="auth-divider">
                  <span>or</span>
                </div>
                <p className="auth-switch">
                  {authMode === "login" ? (
                    <>
                      Don't have an account?{" "}
                      <button
                        className="link"
                        onClick={() => setAuthMode("register")}
                      >
                        Sign Up
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{" "}
                      <button
                        className="link"
                        onClick={() => setAuthMode("login")}
                      >
                        Sign In
                      </button>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="modal-overlay" onClick={() => setShowCheckout(false)}>
          <div
            className="modal modal-large"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Checkout - Shipping Address</h2>
              <button
                className="modal-close"
                onClick={() => setShowCheckout(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="checkout-summary">
                <h3>Order Summary</h3>
                <div className="checkout-items">
                  {cart.map((item) => (
                    <div key={item.productId} className="checkout-item">
                      <span>
                        {item.name} × {item.qty}
                      </span>
                      <span>₹{item.price * item.qty}</span>
                    </div>
                  ))}
                </div>

                {/* Promo Code Section - Always visible at checkout */}
                <div className="promo-section">
                  <h4>Available Offers & Promo Codes</h4>

                  {/* Show available offers with apply buttons */}
                  {!appliedOffer &&
                    hasActiveOffers() &&
                    getActiveOffers().filter((o) => o.code).length > 0 && (
                      <div className="available-offers-list">
                        {getActiveOffers()
                          .filter((offer) => offer.code)
                          .map((offer) => (
                            <div key={offer._id} className="offer-code-item">
                              <div className="offer-code-info">
                                <div className="offer-code-title">
                                  <strong>{offer.title}</strong>
                                  {offer.discountType === "percentage" && (
                                    <span className="offer-discount-badge">
                                      {offer.discountValue}% OFF
                                    </span>
                                  )}
                                  {offer.discountType === "fixed" && (
                                    <span className="offer-discount-badge">
                                      ₹{offer.discountValue} OFF
                                    </span>
                                  )}
                                </div>
                                <div className="offer-code-display-checkout">
                                  <code>{offer.code}</code>
                                  <button
                                    className="btn-copy-code-small"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigator.clipboard.writeText(offer.code);
                                      showSuccess("Code copied!");
                                    }}
                                    title="Copy code"
                                  >
                                    📋
                                  </button>
                                </div>
                              </div>
                              <button
                                className="btn-apply-code-checkout"
                                onClick={() => {
                                  if (offer.code && offer.code.trim()) {
                                    applyPromoCode(offer.code);
                                  }
                                }}
                              >
                                Apply
                              </button>
                            </div>
                          ))}
                      </div>
                    )}

                  {/* Show applied offer status */}
                  {appliedOffer && (
                    <div className="applied-offer">
                      <span>✓ {appliedOffer.code} Applied</span>
                      <button
                        className="btn-remove-offer"
                        onClick={removeOffer}
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {/* Show message if no offers available */}
                  {!appliedOffer &&
                    (!hasActiveOffers() ||
                      getActiveOffers().filter((o) => o.code).length === 0) && (
                      <div className="no-offers-message">
                        <p>No active promo codes available at the moment.</p>
                      </div>
                    )}
                </div>

                <div className="checkout-total">
                  <div className="total-row">
                    <span>Subtotal:</span>
                    <span>₹{getCartTotal()}</span>
                  </div>
                  {appliedOffer && (
                    <div className="total-row discount-row">
                      <span>Discount ({appliedOffer.code}):</span>
                      <span style={{ color: "#10b981" }}>
                        -₹{calculateDiscount(getCartTotal())}
                      </span>
                    </div>
                  )}
                  <div className="total-row final-total">
                    <strong>Total:</strong>
                    <strong>₹{calculateFinalTotal()}</strong>
                  </div>
                </div>
              </div>

              <div className="address-form">
                <h3>Shipping Address</h3>
                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Enter your full name"
                    value={shippingAddress.fullName}
                    onChange={(e) =>
                      setShippingAddress({
                        ...shippingAddress,
                        fullName: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Phone Number *</label>
                  <input
                    className="input"
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={shippingAddress.phone}
                    onChange={(e) =>
                      setShippingAddress({
                        ...shippingAddress,
                        phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                      })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Address Line 1 *</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="House/Flat No., Building Name"
                    value={shippingAddress.addressLine1}
                    onChange={(e) =>
                      setShippingAddress({
                        ...shippingAddress,
                        addressLine1: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Address Line 2</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Street, Area, Landmark (optional)"
                    value={shippingAddress.addressLine2}
                    onChange={(e) =>
                      setShippingAddress({
                        ...shippingAddress,
                        addressLine2: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>City *</label>
                    <input
                      className="input"
                      type="text"
                      placeholder="City"
                      value={shippingAddress.city}
                      onChange={(e) =>
                        setShippingAddress({
                          ...shippingAddress,
                          city: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>State *</label>
                    <input
                      className="input"
                      type="text"
                      placeholder="State"
                      value={shippingAddress.state}
                      onChange={(e) =>
                        setShippingAddress({
                          ...shippingAddress,
                          state: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Pincode *</label>
                    <input
                      className="input"
                      type="text"
                      placeholder="6-digit pincode"
                      value={shippingAddress.pincode}
                      onChange={(e) =>
                        setShippingAddress({
                          ...shippingAddress,
                          pincode: e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6),
                        })
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Country</label>
                    <input
                      className="input"
                      type="text"
                      value={shippingAddress.country}
                      onChange={(e) =>
                        setShippingAddress({
                          ...shippingAddress,
                          country: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="checkout-actions">
                <button
                  className="btn btn-outline"
                  onClick={() => setShowCheckout(false)}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={checkout}
                  disabled={loading}
                >
                  {loading ? "Placing Order..." : "Place Order"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="main">
        {/* Hero Section */}
        <div className="hero-section">
          <div className="container">
            <div className="hero-content">
              <h1 className="hero-title">Welcome to MedShop</h1>
              <p className="hero-subtitle">
                Your Trusted Medical Store - Quality Healthcare Products at Your
                Doorstep
              </p>
              <div className="hero-features">
                <div className="hero-feature">
                  <span className="feature-icon">🚚</span>
                  <span>Fast Delivery</span>
                </div>
                <div className="hero-feature">
                  <span className="feature-icon">💊</span>
                  <span>Genuine Products</span>
                </div>
                <div className="hero-feature">
                  <span className="feature-icon">💰</span>
                  <span>Best Prices</span>
                </div>
                <div className="hero-feature">
                  <span className="feature-icon">⭐</span>
                  <span>Trusted by Thousands</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container">
          <div className="layout">
            {/* Offers Section */}
            {hasActiveOffers() && (
              <div className="offers-section">
                <div className="section-header">
                  <h2>🎁 Today's Special Offers</h2>
                </div>
                <div className="offers-grid">
                  {getActiveOffers().map((offer) => (
                    <div key={offer._id} className="offer-card">
                      <div className="offer-badge">
                        {offer.discountType === "percentage" && (
                          <span className="discount-badge">
                            {offer.discountValue}% OFF
                          </span>
                        )}
                        {offer.discountType === "fixed" && (
                          <span className="discount-badge">
                            ₹{offer.discountValue} OFF
                          </span>
                        )}
                        {offer.discountType === "giftcard" && (
                          <span className="discount-badge">
                            Gift Card ₹{offer.giftCardAmount}
                          </span>
                        )}
                      </div>
                      <h3 className="offer-title">{offer.title}</h3>
                      <p className="offer-description">{offer.description}</p>
                      {offer.minPurchase > 0 && (
                        <p className="offer-min-purchase">
                          Min. Purchase: ₹{offer.minPurchase}
                        </p>
                      )}
                      <div className="offer-validity">
                        Valid till:{" "}
                        {new Date(offer.endDate).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Products Section */}
            <div className="products-section">
              <div className="section-header">
                <div>
                  <h2>Our Products</h2>
                  <p className="section-description">
                    Browse through our wide range of healthcare products
                  </p>
                </div>
                <div className="search-box">
                  <input
                    type="text"
                    className="input search-input"
                    placeholder="🔍 Search products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {loading && products.length === 0 ? (
                <div className="loading">Loading products...</div>
              ) : filteredProducts.length === 0 ? (
                <div className="empty-state">
                  {searchQuery
                    ? "No products found matching your search"
                    : "No products available"}
                </div>
              ) : (
                <div className="products-grid">
                  {filteredProducts.map((p) => (
                    <div key={p._id} className="product-card">
                      <div className="product-image">
                        <span className="product-icon">💊</span>
                        {p.stock <= 0 && (
                          <span className="badge out-of-stock">
                            Out of Stock
                          </span>
                        )}
                      </div>
                      <div className="product-info">
                        <h3 className="product-name">{p.name}</h3>
                        <p className="product-description">
                          {p.description || "No description available"}
                        </p>

                        {/* Rating and Reviews */}
                        {(p.rating > 0 || p.reviewCount > 0) && (
                          <div className="product-rating">
                            <div className="rating-stars">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <span
                                  key={star}
                                  className={`star ${star <= Math.round(p.rating) ? "filled" : ""}`}
                                >
                                  ★
                                </span>
                              ))}
                            </div>
                            <span className="rating-value">
                              {p.rating.toFixed(1)}
                            </span>
                            {p.reviewCount > 0 && (
                              <span className="review-count">
                                (
                                {p.reviewCount > 1000
                                  ? `${(p.reviewCount / 1000).toFixed(1)}K`
                                  : p.reviewCount}
                                )
                              </span>
                            )}
                          </div>
                        )}

                        {/* Sales Count */}
                        {p.salesCount > 0 && (
                          <div className="product-sales">
                            {p.salesCount > 1000
                              ? `${(p.salesCount / 1000).toFixed(0)}K+`
                              : `${p.salesCount}+`}{" "}
                            bought in past month
                          </div>
                        )}

                        {/* Limited Time Deal Badge */}
                        {p.isLimitedDeal && (
                          <div className="limited-deal-badge">
                            Limited time deal
                          </div>
                        )}

                        {/* Pricing */}
                        <div className="product-pricing">
                          <div className="price-row">
                            <span className="current-price">₹{p.price}</span>
                            {p.originalPrice && p.originalPrice > p.price && (
                              <>
                                <span className="original-price">
                                  M.R.P.: ₹{p.originalPrice}
                                </span>
                                <span className="discount-badge">
                                  (
                                  {Math.round(
                                    ((p.originalPrice - p.price) /
                                      p.originalPrice) *
                                      100,
                                  )}
                                  % off)
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="product-footer">
                          <div className="product-stock">
                            {p.stock > 0 ? (
                              <span className="stock-available">
                                In Stock ({p.stock} available)
                              </span>
                            ) : (
                              <span className="stock-unavailable">
                                Out of Stock
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          className="btn btn-primary btn-block"
                          onClick={() => addToCart(p)}
                          disabled={p.stock <= 0}
                        >
                          {p.stock <= 0 ? "Out of Stock" : "Add to Cart"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Invoice Modal */}
      {showInvoice && selectedOrderForInvoice && (
        <div className="modal-overlay" onClick={() => setShowInvoice(false)}>
          <div
            className="modal modal-large invoice-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "800px" }}
          >
            <div className="modal-header">
              <h2>Invoice</h2>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  className="btn btn-outline"
                  onClick={() => {
                    // Hide everything except invoice before printing
                    const body = document.body;
                    const originalOverflow = body.style.overflow;
                    body.style.overflow = "hidden";

                    // Trigger print
                    window.print();

                    // Restore after print
                    setTimeout(() => {
                      body.style.overflow = originalOverflow;
                    }, 100);
                  }}
                >
                  🖨️ Print
                </button>
                <button
                  className="modal-close"
                  onClick={() => setShowInvoice(false)}
                >
                  ×
                </button>
              </div>
            </div>
            <div className="modal-body invoice-body">
              <div className="invoice-container">
                {/* Invoice Header */}
                <div className="invoice-header">
                  <div>
                    <h1 className="invoice-title">💊 MedShop</h1>
                    <p className="invoice-subtitle">
                      Your Trusted Medical Store
                    </p>
                  </div>
                  <div className="invoice-number">
                    <h2 className="invoice-heading">INVOICE</h2>
                    <p className="invoice-id">
                      #{selectedOrderForInvoice._id.slice(-8).toUpperCase()}
                    </p>
                  </div>
                </div>

                {/* Invoice Details */}
                <div className="invoice-details">
                  <div className="invoice-bill-to">
                    <h3 className="invoice-section-title">Bill To:</h3>
                    <p className="invoice-detail-line">
                      <strong>
                        {selectedOrderForInvoice.shippingAddress?.fullName ||
                          authUser?.name ||
                          "Customer"}
                      </strong>
                    </p>
                    {authUser?.email && (
                      <p className="invoice-detail-line invoice-detail-muted">
                        {authUser.email}
                      </p>
                    )}
                    {selectedOrderForInvoice.shippingAddress && (
                      <>
                        <p className="invoice-detail-line invoice-detail-muted">
                          {selectedOrderForInvoice.shippingAddress.phone}
                        </p>
                        <p className="invoice-detail-line invoice-detail-muted">
                          {selectedOrderForInvoice.shippingAddress.addressLine1}
                          {selectedOrderForInvoice.shippingAddress
                            .addressLine2 &&
                            `, ${selectedOrderForInvoice.shippingAddress.addressLine2}`}
                        </p>
                        <p className="invoice-detail-line invoice-detail-muted">
                          {selectedOrderForInvoice.shippingAddress.city},{" "}
                          {selectedOrderForInvoice.shippingAddress.state} -{" "}
                          {selectedOrderForInvoice.shippingAddress.pincode}
                        </p>
                        <p className="invoice-detail-line invoice-detail-muted">
                          {selectedOrderForInvoice.shippingAddress.country}
                        </p>
                      </>
                    )}
                  </div>
                  <div className="invoice-meta">
                    <p className="invoice-detail-line">
                      <strong>Invoice Date:</strong>{" "}
                      {new Date(
                        selectedOrderForInvoice.createdAt,
                      ).toLocaleDateString()}
                    </p>
                    <p className="invoice-detail-line">
                      <strong>Payment Status:</strong>{" "}
                      <span
                        className={`payment-status ${selectedOrderForInvoice.paymentStatus === "paid" ? "paid" : "unpaid"}`}
                      >
                        {selectedOrderForInvoice.paymentStatus === "paid"
                          ? "✓ Paid"
                          : selectedOrderForInvoice.paymentStatus}
                      </span>
                    </p>
                    {selectedOrderForInvoice.paymentId && (
                      <p className="invoice-detail-line invoice-detail-muted invoice-payment-id">
                        Payment ID:{" "}
                        {selectedOrderForInvoice.paymentId.slice(-12)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Invoice Items Table */}
                <div className="invoice-items">
                  <table className="invoice-table">
                    <thead>
                      <tr className="invoice-table-header">
                        <th className="invoice-th">Item</th>
                        <th className="invoice-th invoice-th-center">
                          Quantity
                        </th>
                        <th className="invoice-th invoice-th-right">Price</th>
                        <th className="invoice-th invoice-th-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrderForInvoice.items.map((item, idx) => (
                        <tr key={idx} className="invoice-table-row">
                          <td className="invoice-td">{item.name}</td>
                          <td className="invoice-td invoice-td-center">
                            {item.qty}
                          </td>
                          <td className="invoice-td invoice-td-right">
                            ₹{item.price}
                          </td>
                          <td className="invoice-td invoice-td-right">
                            ₹{item.price * item.qty}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Invoice Total */}
                <div className="invoice-total">
                  <div className="invoice-total-wrapper">
                    <div className="invoice-total-box">
                      <div className="invoice-total-row">
                        <strong className="invoice-total-label">Total:</strong>
                        <strong className="invoice-total-amount">
                          ₹{selectedOrderForInvoice.total}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Invoice Footer */}
                <div className="invoice-footer">
                  <p className="invoice-footer-text">
                    Thank you for your purchase!
                  </p>
                  <p className="invoice-footer-note">
                    This is a computer-generated invoice and does not require a
                    signature.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
