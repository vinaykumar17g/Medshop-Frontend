import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./AdminDashboard.css";
import ProductManagement from "./ProductManagement";
import OrderManagement from "./OrderManagement";
import OfferManagement from "./OfferManagement";
import Analytics from "./Analytics";

const API_URL =
  process.env.REACT_APP_API_URL ||
  "https://medshop-backend-w6ny.vercel.app/api";

function AdminDashboard({ user, onClose = null }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(() => {
    const savedTheme = localStorage.getItem("adminTheme");
    return savedTheme ? savedTheme === "dark" : false;
  });
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Apply theme class to body or root element
    if (isDarkTheme) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
    }
    localStorage.setItem("adminTheme", isDarkTheme ? "dark" : "light");
  }, [isDarkTheme]);

  const toggleTheme = () => {
    setIsDarkTheme(!isDarkTheme);
  };

  useEffect(() => {
    fetchStats();
  }, []);

  async function fetchStats() {
    try {
      setLoading(true);
      const [productsRes, ordersRes] = await Promise.all([
        axios.get(`${API_URL}/products`),
        axios.get(`${API_URL}/orders`),
      ]);

      const products = productsRes.data;
      const orders = ordersRes.data;

      const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
      const pendingOrders = orders.filter(
        (o) => o.deliveryStatus === "pending",
      ).length;

      setStats({
        totalProducts: products.length,
        totalOrders: orders.length,
        totalRevenue,
        pendingOrders,
      });
    } catch (e) {
      console.error("Failed to fetch stats", e);
    } finally {
      setLoading(false);
    }
  }

  const menuItems = [
    {
      section: "GENERAL",
      items: [
        {
          id: "overview",
          label: "Overview",
          icon: "📊",
          badge: null,
          hasArrow: true,
        },
        {
          id: "products",
          label: "Products",
          icon: "📦",
          badge: "Hot",
          badgeColor: "purple",
          hasArrow: true,
        },
        {
          id: "orders",
          label: "Orders",
          icon: "🛒",
          badge: null,
          hasArrow: true,
        },
        {
          id: "offers",
          label: "Offers",
          icon: "🎁",
          badge: null,
          hasArrow: true,
        },
      ],
    },
    {
      section: "EXTRA",
      items: [
        {
          id: "analytics",
          label: "Analytics",
          icon: "📈",
          badge: "Beta",
          badgeColor: "green",
          hasArrow: false,
        },
        {
          id: "settings",
          label: "Settings",
          icon: "⚙️",
          badge: null,
          hasArrow: false,
        },
      ],
    },
  ];

  return (
    <div
      className={`admin-dashboard ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${isDarkTheme ? "dark-theme" : "light-theme"}`}
    >
      {/* Background Image */}
      <div className="admin-background"></div>

      {/* Sidebar Navigation */}
      <div className="admin-sidebar">
        <div className="sidebar-header">
          <h2 className="sidebar-brand">MedShop</h2>
          <div className="sidebar-header-actions">
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title={
                isDarkTheme ? "Switch to Light Theme" : "Switch to Dark Theme"
              }
            >
              {isDarkTheme ? "☀️" : "🌙"}
            </button>
            <button
              className="sidebar-toggle"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? "→" : "←"}
            </button>
          </div>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((section, sectionIndex) => (
            <div key={sectionIndex} className="nav-section">
              {!sidebarCollapsed && (
                <div className="nav-section-title">{section.section}</div>
              )}
              {section.items.map((item) => (
                <button
                  key={item.id}
                  className={`nav-item ${activeTab === item.id ? "active" : ""}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {!sidebarCollapsed && (
                    <>
                      <span className="nav-label">{item.label}</span>
                      {item.badge && (
                        <span
                          className={`nav-badge ${item.badgeColor || "purple"}`}
                        >
                          {item.badge}
                        </span>
                      )}
                      {item.hasArrow && <span className="nav-arrow">→</span>}
                    </>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {!sidebarCollapsed && (
          <div className="sidebar-footer">
            <button
              className="btn btn-outline btn-sm"
              onClick={() => navigate("/")}
            >
              Back to Shop
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="admin-main-content">
        {activeTab === "overview" && (
          <div className="overview-section">
            <h2>Dashboard Overview</h2>
            {loading ? (
              <div className="loading">Loading statistics...</div>
            ) : (
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon">📦</div>
                  <div className="stat-info">
                    <div className="stat-label">Total Products</div>
                    <div className="stat-value">{stats.totalProducts}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">🛒</div>
                  <div className="stat-info">
                    <div className="stat-label">Total Orders</div>
                    <div className="stat-value">{stats.totalOrders}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">💰</div>
                  <div className="stat-info">
                    <div className="stat-label">Total Revenue</div>
                    <div className="stat-value">₹{stats.totalRevenue}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">⏳</div>
                  <div className="stat-info">
                    <div className="stat-label">Pending Orders</div>
                    <div className="stat-value">{stats.pendingOrders}</div>
                  </div>
                </div>
              </div>
            )}
            <div className="welcome-section">
              <h3>Welcome, {user?.name || "Admin"}!</h3>
              <p>Manage your medical shop from this dashboard.</p>
              <div className="quick-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => setActiveTab("products")}
                >
                  Add New Product
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => setActiveTab("orders")}
                >
                  View All Orders
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "products" && (
          <ProductManagement onUpdate={fetchStats} />
        )}

        {activeTab === "orders" && <OrderManagement />}

        {activeTab === "offers" && <OfferManagement />}
        {activeTab === "analytics" && <Analytics />}
        {activeTab === "settings" && (
          <div className="admin-content-card">
            <h2>Settings</h2>
            <p>Settings panel coming soon...</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
