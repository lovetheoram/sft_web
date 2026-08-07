import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import axios from "axios";
import { API_BASE_URL } from "../../api";
import LoadingSpinner from "../common/LoadingSpinner";

const AdminUserPanel = () => {
  const { isSuperAdmin, buildingId } = useAuth();

  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(isSuperAdmin ? "" : (buildingId ?? ""));
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  const token = localStorage.getItem("access_token") || localStorage.getItem("token");
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  // Lazy: no auto-fetch — user clicks "Load Users"
  const loadData = async () => {
    setLoading(true);
    try {
      // Run buildings fetch (super admin) and users fetch in parallel — no waterfall
      const [buildingRes, userRes] = await Promise.all([
        isSuperAdmin
          ? axios.get(`${API_BASE_URL}/api/building/`, authHeader).catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
        axios.get(`${API_BASE_URL}/api/users/`, authHeader),
      ]);

      if (isSuperAdmin && Array.isArray(buildingRes.data)) {
        setBuildings(buildingRes.data);
      }
      setUsers(Array.isArray(userRes.data) ? userRes.data : []);
      setFetched(true);
    } catch (err) {
      console.error("Error loading admin user data:", err);
    } finally {
      setLoading(false);
    }
  };

  // Client-side filtering after data is loaded
  useEffect(() => {
    let data = [...users];
    if (selectedBuilding) {
      data = data.filter((u) => String(u.flat?.building?.id) === String(selectedBuilding));
    }
    if (roleFilter) {
      data = data.filter((u) => u.role === roleFilter);
    }
    setFilteredUsers(data);
  }, [users, selectedBuilding, roleFilter]);

  const handleDelete = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/users/${userId}/`, authHeader);
      loadData();
    } catch (err) {
      console.error("Error deleting user:", err);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await axios.patch(`${API_BASE_URL}/api/users/${userId}/`, { role: newRole }, authHeader);
      loadData();
    } catch (err) {
      console.error("Error updating role:", err);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              👤 User Management
              {fetched && <span className="text-xs text-slate-400 font-normal">{filteredUsers.length}/{users.length} users</span>}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Manage residents, admins, roles and building assignments</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!fetched ? (
              <button onClick={loadData}
                className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition">
                📥 Load Users
              </button>
            ) : (
              <button onClick={loadData}
                className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition">
                🔄 Refresh
              </button>
            )}
          </div>
        </div>

        {/* Filters — shown only after data is fetched */}
        {fetched && (
          <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100">
            {isSuperAdmin && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">Building:</label>
                <select
                  value={selectedBuilding}
                  onChange={(e) => setSelectedBuilding(e.target.value)}
                  className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-sky-500"
                >
                  <option value="">All Buildings</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-600">Role:</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-sky-500"
              >
                <option value="">All Roles</option>
                <option value="admin">Admin</option>
                <option value="member">Member</option>
                <option value="resident">Resident</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {loading && (
        <div className="py-10 flex justify-center"><LoadingSpinner size="lg" label="Loading users..." /></div>
      )}

      {/* Lazy state */}
      {!fetched && !loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <div className="text-4xl">👤</div>
          <p className="text-slate-600 text-sm font-semibold">User list not loaded yet</p>
          <p className="text-slate-400 text-xs">Click "Load Users" to fetch all society members</p>
          <button onClick={loadData}
            className="mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm px-5 py-2.5 rounded-lg shadow-sm transition">
            📥 Load Users
          </button>
        </div>
      )}

      {/* Empty state */}
      {fetched && !loading && filteredUsers.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <div className="text-3xl mb-2">🔍</div>
          <p className="text-slate-500 text-sm">No users match the current filter.</p>
        </div>
      )}

      {/* User Table */}
      {fetched && !loading && filteredUsers.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {["ID", "Username", "Email", "Role", "Flat", "Building", "Actions"].map(h => (
                    <th key={h} className="px-3 py-2.5 text-left font-semibold text-slate-700">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition">
                    <td className="px-3 py-2.5 font-mono text-slate-500">#{u.id}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{u.username}</td>
                    <td className="px-3 py-2.5 text-slate-600">{u.email || "—"}</td>
                    <td className="px-3 py-2.5">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="bg-white border border-slate-300 text-slate-700 text-xs rounded px-2 py-1 focus:outline-none focus:border-sky-500"
                      >
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                        <option value="resident">Resident</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{u.flat?.number || "—"}</td>
                    <td className="px-3 py-2.5 text-slate-600">{u.flat?.building?.name || "—"}</td>
                    <td className="px-3 py-2.5">
                      <button onClick={() => handleDelete(u.id)}
                        className="text-rose-600 hover:text-rose-800 font-semibold text-xs hover:underline transition">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUserPanel;
