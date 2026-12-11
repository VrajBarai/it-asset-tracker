import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import "./App.css";

const api = axios.create({
  baseURL: "http://localhost:8000",
});

const STATUS_COLORS = {
  Available: { background: "#dcfce7", color: "#166534" },
  Assigned: { background: "#dbeafe", color: "#1e40af" },
  Maintenance: { background: "#fef3c7", color: "#92400e" },
  Retired: { background: "#f3f4f6", color: "#374151" },
};

function App() {
  const [assets, setAssets] = useState([]);
  const [form, setForm] = useState({
    asset_name: "",
    category: "Laptop",
    assigned_to: "",
    status: "Available",
    purchase_cost: "",
  });
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortField, setSortField] = useState("id");
  const [sortDirection, setSortDirection] = useState("asc");

  // Auto-dismiss success & error banners after 5 seconds
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  // Fetch all assets from FastAPI
  const fetchAssets = async () => {
    setLoading(true);
    try {
      const res = await api.get("/assets");
      setAssets(res.data);
      setError("");
    } catch (err) {
      setError("Failed to fetch assets. Ensure FastAPI is running on port 8000.");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  // Live KPI metrics derived from assets state
  const kpiStats = useMemo(() => {
    return assets.reduce(
      (acc, item) => {
        acc.total += 1;
        acc.totalValue += Number(item.purchase_cost || 0);
        if (item.status === "Assigned") acc.assigned += 1;
        if (item.status === "Available") acc.available += 1;
        if (item.status === "Maintenance") acc.maintenance += 1;
        return acc;
      },
      { total: 0, assigned: 0, available: 0, maintenance: 0, totalValue: 0 }
    );
  }, [assets]);

  // Handle column sorting
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Derived list with search filter, status filter, and sorting
  const filteredAssets = useMemo(() => {
    let result = [...assets];

    if (statusFilter !== "ALL") {
      result = result.filter((a) => a.status === statusFilter);
    }

    const q = filter.trim().toLowerCase();
    if (q) {
      result = result.filter(
        (a) =>
          String(a.id).includes(q) ||
          a.asset_name?.toLowerCase().includes(q) ||
          a.category?.toLowerCase().includes(q) ||
          a.assigned_to?.toLowerCase().includes(q) ||
          a.status?.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (sortField === "id" || sortField === "purchase_cost") {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else {
        aVal = String(aVal || "").toLowerCase();
        bVal = String(bVal || "").toLowerCase();
      }

      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [assets, filter, statusFilter, sortField, sortDirection]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm({
      asset_name: "",
      category: "Laptop",
      assigned_to: "",
      status: "Available",
      purchase_cost: "",
    });
    setEditId(null);
  };

  // Create or update asset
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    const payload = {
      asset_name: form.asset_name.trim(),
      category: form.category,
      assigned_to: form.assigned_to.trim() || "Unassigned",
      status: form.status,
      purchase_cost: Number(form.purchase_cost),
    };

    try {
      if (editId) {
        await api.put(`/assets/${editId}`, payload);
        setMessage(`Asset #${editId} updated successfully`);
      } else {
        await api.post("/assets", payload);
        setMessage("New asset registered successfully");
      }
      resetForm();
      fetchAssets();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        Array.isArray(detail)
          ? detail.map((d) => `${d.loc?.slice(-1)[0]}: ${d.msg}`).join(", ")
          : detail || "Operation failed"
      );
    }
    setLoading(false);
  };

  // Populate form for editing
  const handleEdit = (asset) => {
    setForm({
      asset_name: asset.asset_name,
      category: asset.category,
      assigned_to: asset.assigned_to || "",
      status: asset.status,
      purchase_cost: asset.purchase_cost,
    });
    setEditId(asset.id);
    setMessage("");
    setError("");
  };

  // Delete asset
  const handleDelete = async (id, name) => {
    const ok = window.confirm(`Remove "${name}" (ID #${id}) from asset inventory?`);
    if (!ok) return;
    setLoading(true);
    setMessage("");
    setError("");
    try {
      await api.delete(`/assets/${id}`);
      setMessage(`Asset "${name}" deleted successfully`);
      if (editId === id) resetForm();
      fetchAssets();
    } catch (err) {
      setError("Failed to delete asset");
    }
    setLoading(false);
  };

  const formatCurrency = (n) =>
    Number(n || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="app-bg">
      <header className="topbar">
        <div className="brand">
          <span className="brand-badge">💻</span>
          <h1>IT Asset &amp; Equipment Tracker</h1>
        </div>
        <div className="top-actions">
          <button className="btn btn-light" onClick={fetchAssets} disabled={loading}>
            Refresh
          </button>
        </div>
      </header>

      <div className="container">
        {/* KPI Summary Strip + Search & Status Filter */}
        <div className="stats" style={{ flexWrap: "wrap", gap: "10px" }}>
          <div className="chip">Total Assets: {kpiStats.total}</div>
          <div className="chip">Assigned: {kpiStats.assigned}</div>
          <div className="chip">Available: {kpiStats.available}</div>
          <div className="chip">Maintenance: {kpiStats.maintenance}</div>
          <div className="chip">Total Value: ₹{formatCurrency(kpiStats.totalValue)}</div>

          <div className="search" style={{ display: "flex", gap: "8px", marginLeft: "auto" }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #d1d5db" }}
            >
              <option value="ALL">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Assigned">Assigned</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Retired">Retired</option>
            </select>
            <input
              type="text"
              placeholder="Search by ID, asset, category, or assignee..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        </div>

        <div className="content-grid">
          {/* Create / Edit Asset Form */}
          <div className="card form-card">
            <h2>{editId ? `Edit Asset #${editId}` : "Register New Asset"}</h2>
            <form onSubmit={handleSubmit} className="product-form">
              <input
                type="text"
                name="asset_name"
                placeholder="Asset Name (e.g., MacBook Pro 16)"
                value={form.asset_name}
                onChange={handleChange}
                required
              />

              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                style={{ padding: "10px", borderRadius: "8px", border: "1px solid #d1d5db" }}
              >
                <option value="Laptop">Laptop</option>
                <option value="Monitor">Monitor</option>
                <option value="Networking">Networking</option>
                <option value="Peripheral">Peripheral</option>
                <option value="Mobile Device">Mobile Device</option>
                <option value="Software License">Software License</option>
              </select>

              <input
                type="text"
                name="assigned_to"
                placeholder="Assigned To (or leave blank for Unassigned)"
                value={form.assigned_to}
                onChange={handleChange}
              />

              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                style={{ padding: "10px", borderRadius: "8px", border: "1px solid #d1d5db" }}
              >
                <option value="Available">Available</option>
                <option value="Assigned">Assigned</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Retired">Retired</option>
              </select>

              <input
                type="number"
                name="purchase_cost"
                placeholder="Purchase Cost (₹)"
                value={form.purchase_cost}
                onChange={handleChange}
                required
                min="1"
                step="0.01"
              />

              <div className="form-actions">
                <button className="btn" type="submit" disabled={loading}>
                  {editId ? "Update Asset" : "Add Asset"}
                </button>
                {editId && (
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => {
                      resetForm();
                      setMessage("");
                      setError("");
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
            {message && <div className="success-msg">{message}</div>}
            {error && <div className="error-msg">{error}</div>}
          </div>

          {/* Asset Inventory Table */}
          <div className="card list-card">
            <h2>Asset Inventory ({filteredAssets.length})</h2>
            {loading ? (
              <div className="loader">Loading assets...</div>
            ) : (
              <div className="scroll-x">
                <table className="product-table">
                  <thead>
                    <tr>
                      <th
                        className={`sortable ${sortField === "id" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("id")}
                      >
                        ID
                      </th>
                      <th
                        className={`sortable ${sortField === "asset_name" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("asset_name")}
                      >
                        Asset Name
                      </th>
                      <th
                        className={`sortable ${sortField === "category" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("category")}
                      >
                        Category
                      </th>
                      <th
                        className={`sortable ${sortField === "assigned_to" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("assigned_to")}
                      >
                        Assigned To
                      </th>
                      <th
                        className={`sortable ${sortField === "status" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("status")}
                      >
                        Status
                      </th>
                      <th
                        className={`sortable ${sortField === "purchase_cost" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("purchase_cost")}
                      >
                        Purchase Cost
                      </th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssets.map((asset) => {
                      const badgeStyle = STATUS_COLORS[asset.status] || STATUS_COLORS.Retired;
                      return (
                        <tr key={asset.id}>
                          <td>{asset.id}</td>
                          <td className="name-cell">{asset.asset_name}</td>
                          <td>{asset.category}</td>
                          <td>{asset.assigned_to || "Unassigned"}</td>
                          <td>
                            <span
                              style={{
                                ...badgeStyle,
                                padding: "4px 10px",
                                borderRadius: "999px",
                                fontSize: "0.8rem",
                                fontWeight: 600,
                                display: "inline-block",
                              }}
                            >
                              {asset.status}
                            </span>
                          </td>
                          <td className="price-cell">₹{formatCurrency(asset.purchase_cost)}</td>
                          <td>
                            <div className="row-actions">
                              <button className="btn btn-edit" onClick={() => handleEdit(asset)}>
                                Edit
                              </button>
                              <button
                                className="btn btn-delete"
                                onClick={() => handleDelete(asset.id, asset.asset_name)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredAssets.length === 0 && (
                      <tr>
                        <td colSpan={7} className="empty">
                          No matching IT assets found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;