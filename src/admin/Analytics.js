import React, { useState, useEffect } from "react";
import axios from "axios";
import "./AdminDashboard.css";

const API_URL =
  process.env.REACT_APP_API_URL ||
  "https://medshop-backend-w6ny.vercel.app/api";

function Analytics() {
  const [loading, setLoading] = useState(false);
  const [analytics, setAnalytics] = useState({
    revenue: {
      total: 0,
      today: 0,
      thisMonth: 0,
      thisYear: 0,
    },
    orders: {
      total: 0,
      today: 0,
      thisMonth: 0,
      pending: 0,
      completed: 0,
    },
    products: {
      total: 0,
      lowStock: 0,
      outOfStock: 0,
      topSelling: [],
    },
    customers: {
      total: 0,
      newThisMonth: 0,
    },
    offers: {
      total: 0,
      active: 0,
      usageCount: 0,
    },
    recentOrders: [],
    salesByMonth: [],
  });

  useEffect(() => {
    fetchAnalytics();
  }, []);

  async function fetchAnalytics() {
    try {
      setLoading(true);
      const [ordersRes, productsRes, offersRes] = await Promise.all([
        axios.get(`${API_URL}/orders`),
        axios.get(`${API_URL}/products`),
        axios.get(`${API_URL}/offers/all`),
      ]);

      const orders = ordersRes.data || [];
      const products = productsRes.data || [];
      const offers = offersRes.data || [];

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const thisYear = new Date(now.getFullYear(), 0, 1);

      // Revenue calculations
      const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
      const todayRevenue = orders
        .filter((o) => new Date(o.createdAt) >= today)
        .reduce((sum, o) => sum + (o.total || 0), 0);
      const monthRevenue = orders
        .filter((o) => new Date(o.createdAt) >= thisMonth)
        .reduce((sum, o) => sum + (o.total || 0), 0);
      const yearRevenue = orders
        .filter((o) => new Date(o.createdAt) >= thisYear)
        .reduce((sum, o) => sum + (o.total || 0), 0);

      // Orders calculations
      const todayOrders = orders.filter(
        (o) => new Date(o.createdAt) >= today,
      ).length;
      const monthOrders = orders.filter(
        (o) => new Date(o.createdAt) >= thisMonth,
      ).length;
      const pendingOrders = orders.filter(
        (o) =>
          o.deliveryStatus === "pending" || o.deliveryStatus === "confirmed",
      ).length;
      const completedOrders = orders.filter(
        (o) => o.deliveryStatus === "delivered",
      ).length;

      // Products calculations
      const lowStock = products.filter(
        (p) => (p.stock || 0) > 0 && (p.stock || 0) < 10,
      ).length;
      const outOfStock = products.filter((p) => (p.stock || 0) === 0).length;

      // Top selling products
      const productSales = {};
      orders.forEach((order) => {
        if (order.items) {
          order.items.forEach((item) => {
            if (!productSales[item.name]) {
              productSales[item.name] = {
                name: item.name,
                sales: 0,
                revenue: 0,
              };
            }
            productSales[item.name].sales += item.qty || 0;
            productSales[item.name].revenue +=
              (item.price || 0) * (item.qty || 0);
          });
        }
      });
      const topSelling = Object.values(productSales)
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 5);

      // Offers calculations
      const activeOffers = offers.filter(
        (o) =>
          o.isActive &&
          o.startDate &&
          o.endDate &&
          new Date(o.startDate) <= now &&
          new Date(o.endDate) >= now,
      ).length;
      const totalUsage = offers.reduce(
        (sum, o) => sum + (o.usageCount || 0),
        0,
      );

      // Sales by month (last 6 months)
      const salesByMonth = [];
      for (let i = 5; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        const monthOrders = orders.filter(
          (o) =>
            new Date(o.createdAt) >= monthDate &&
            new Date(o.createdAt) <= monthEnd,
        );
        const monthRevenue = monthOrders.reduce(
          (sum, o) => sum + (o.total || 0),
          0,
        );
        salesByMonth.push({
          month: monthDate.toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
          }),
          revenue: monthRevenue,
          orders: monthOrders.length,
        });
      }

      // Recent orders
      const recentOrders = orders
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

      setAnalytics({
        revenue: {
          total: totalRevenue,
          today: todayRevenue,
          thisMonth: monthRevenue,
          thisYear: yearRevenue,
        },
        orders: {
          total: orders.length,
          today: todayOrders,
          thisMonth: monthOrders,
          pending: pendingOrders,
          completed: completedOrders,
        },
        products: {
          total: products.length,
          lowStock,
          outOfStock,
          topSelling,
        },
        customers: {
          total: new Set(orders.map((o) => o.userId).filter(Boolean)).size,
          newThisMonth: new Set(
            orders
              .filter((o) => new Date(o.createdAt) >= thisMonth)
              .map((o) => o.userId)
              .filter(Boolean),
          ).size,
        },
        offers: {
          total: offers.length,
          active: activeOffers,
          usageCount: totalUsage,
        },
        recentOrders,
        salesByMonth,
      });
    } catch (e) {
      console.error("Failed to fetch analytics", e);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="admin-content-card">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-container">
      {/* Header */}
      <div className="section-header">
        <div className="header-content-with-icon">
          <div className="header-icon-wrapper">
            <span className="header-icon">📈</span>
          </div>
          <div>
            <h3 className="card-title">Analytics Dashboard</h3>
            <p className="card-subtitle">
              Real-time insights and performance metrics
            </p>
          </div>
        </div>
      </div>

      {/* Revenue Cards */}
      <div className="analytics-grid">
        <div className="analytics-card revenue-card">
          <div className="analytics-card-header">
            <span className="analytics-icon">💰</span>
            <h4>Total Revenue</h4>
          </div>
          <div className="analytics-value">
            ₹{analytics.revenue.total.toLocaleString()}
          </div>
          <div className="analytics-breakdown">
            <div className="breakdown-item">
              <span className="breakdown-label">Today</span>
              <span className="breakdown-value">
                ₹{analytics.revenue.today.toLocaleString()}
              </span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">This Month</span>
              <span className="breakdown-value">
                ₹{analytics.revenue.thisMonth.toLocaleString()}
              </span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">This Year</span>
              <span className="breakdown-value">
                ₹{analytics.revenue.thisYear.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="analytics-card orders-card">
          <div className="analytics-card-header">
            <span className="analytics-icon">🛒</span>
            <h4>Orders</h4>
          </div>
          <div className="analytics-value">{analytics.orders.total}</div>
          <div className="analytics-breakdown">
            <div className="breakdown-item">
              <span className="breakdown-label">Today</span>
              <span className="breakdown-value">{analytics.orders.today}</span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">This Month</span>
              <span className="breakdown-value">
                {analytics.orders.thisMonth}
              </span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">Pending</span>
              <span className="breakdown-value">
                {analytics.orders.pending}
              </span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">Completed</span>
              <span className="breakdown-value">
                {analytics.orders.completed}
              </span>
            </div>
          </div>
        </div>

        <div className="analytics-card products-card">
          <div className="analytics-card-header">
            <span className="analytics-icon">📦</span>
            <h4>Products</h4>
          </div>
          <div className="analytics-value">{analytics.products.total}</div>
          <div className="analytics-breakdown">
            <div className="breakdown-item">
              <span className="breakdown-label">Low Stock</span>
              <span className="breakdown-value warning">
                {analytics.products.lowStock}
              </span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">Out of Stock</span>
              <span className="breakdown-value danger">
                {analytics.products.outOfStock}
              </span>
            </div>
          </div>
        </div>

        <div className="analytics-card customers-card">
          <div className="analytics-card-header">
            <span className="analytics-icon">👥</span>
            <h4>Customers</h4>
          </div>
          <div className="analytics-value">{analytics.customers.total}</div>
          <div className="analytics-breakdown">
            <div className="breakdown-item">
              <span className="breakdown-label">New This Month</span>
              <span className="breakdown-value">
                {analytics.customers.newThisMonth}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Tables Section */}
      <div className="analytics-details-grid">
        {/* Top Selling Products */}
        <div className="analytics-section-card">
          <h4 className="section-card-title">Top Selling Products</h4>
          {analytics.products.topSelling.length > 0 ? (
            <div className="top-products-list">
              {analytics.products.topSelling.map((product, idx) => (
                <div key={idx} className="top-product-item">
                  <div className="product-rank">#{idx + 1}</div>
                  <div className="product-info">
                    <div className="product-name">{product.name}</div>
                    <div className="product-stats">
                      <span>{product.sales} sold</span>
                      <span>•</span>
                      <span>₹{product.revenue.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-message">No sales data available</p>
          )}
        </div>

        {/* Sales by Month */}
        <div className="analytics-section-card">
          <h4 className="section-card-title">Sales Trend (Last 6 Months)</h4>
          <div className="sales-chart">
            {analytics.salesByMonth.map((month, idx) => {
              const maxRevenue = Math.max(
                ...analytics.salesByMonth.map((m) => m.revenue || 1),
              );
              const percentage =
                maxRevenue > 0 ? (month.revenue / maxRevenue) * 100 : 0;
              const height = Math.max(percentage, 5);

              return (
                <div key={idx} className="chart-bar-container">
                  <div className="chart-bar-wrapper">
                    <div
                      className="chart-bar"
                      style={{
                        height: `${height}%`,
                      }}
                    ></div>
                  </div>
                  <div className="chart-label">{month.month}</div>
                  <div className="chart-value">
                    ₹{month.revenue.toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="analytics-section-card">
          <h4 className="section-card-title">Recent Orders</h4>
          {analytics.recentOrders.length > 0 ? (
            <div className="recent-orders-list">
              {analytics.recentOrders.map((order) => (
                <div key={order._id} className="recent-order-item">
                  <div className="order-info">
                    <div className="order-id-small">
                      #{order._id.slice(-8).toUpperCase()}
                    </div>
                    <div className="order-date">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="order-amount">₹{order.total}</div>
                  <div
                    className={`order-status-badge status-${order.deliveryStatus}`}
                  >
                    {order.deliveryStatus}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-message">No recent orders</p>
          )}
        </div>

        {/* Offers Performance */}
        <div className="analytics-section-card">
          <h4 className="section-card-title">Offers Performance</h4>
          <div className="offers-stats">
            <div className="offer-stat-item">
              <span className="offer-stat-label">Total Offers</span>
              <span className="offer-stat-value">{analytics.offers.total}</span>
            </div>
            <div className="offer-stat-item">
              <span className="offer-stat-label">Active Offers</span>
              <span className="offer-stat-value">
                {analytics.offers.active}
              </span>
            </div>
            <div className="offer-stat-item">
              <span className="offer-stat-label">Total Usage</span>
              <span className="offer-stat-value">
                {analytics.offers.usageCount}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Analytics;
