import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import axios from "axios";
import { API_BASE_URL } from "../../api";
import LoadingSpinner from "../common/LoadingSpinner";
import financeService from "../../services/financeService";

const AdminUserPanel = () => {
  const { isSuperAdmin, buildingId } = useAuth();

  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(isSuperAdmin ? "" : (buildingId ?? ""));
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  // Payment Modal State
  const [selectedUserForPayment, setSelectedUserForPayment] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentTxId, setPaymentTxId] = useState("CASH");
  const [paymentDesc, setPaymentDesc] = useState("Cash payment received by Building Admin");
  const [paymentSpecialCharge, setPaymentSpecialCharge] = useState("");
  const [specialChargesList, setSpecialChargesList] = useState([]);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentAlert, setPaymentAlert] = useState(null);

  // Delete Modal State
  const [selectedUserForDelete, setSelectedUserForDelete] = useState(null);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState("");
  const [deletingUser, setDeletingUser] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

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

  // Open & Close Delete Modal
  const handleOpenDeleteModal = (user) => {
    setSelectedUserForDelete(user);
    setDeleteConfirmInput("");
    setDeleteError(null);
  };

  const handleCloseDeleteModal = () => {
    setSelectedUserForDelete(null);
    setDeleteConfirmInput("");
    setDeleteError(null);
  };

  const handleConfirmDelete = async (e) => {
    e.preventDefault();
    if (!selectedUserForDelete || deleteConfirmInput.trim() !== "DELETE") return;

    setDeletingUser(true);
    setDeleteError(null);
    try {
      await axios.delete(`${API_BASE_URL}/api/users/${selectedUserForDelete.id}/`, authHeader);
      handleCloseDeleteModal();
      loadData();
    } catch (err) {
      console.error("Error deleting user:", err);
      const errMsg = err.response?.data?.detail || err.response?.data?.error || "Failed to delete user. Please try again.";
      setDeleteError(errMsg);
    } finally {
      setDeletingUser(false);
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

  // Open Make Payment Modal
  const handleOpenPaymentModal = async (user) => {
    setSelectedUserForPayment(user);
    setPaymentAmount("");
    setPaymentDate(new Date().toISOString().split("T")[0]);
    setPaymentTxId("CASH");
    setPaymentDesc(`Cash payment received from ${user.username} by Building Admin`);
    setPaymentSpecialCharge("");
    setPaymentAlert(null);

    // Fetch special charges if available
    try {
      const scData = await financeService.getSpecialCharges();
      const list = Array.isArray(scData) ? scData : (scData.results || []);
      setSpecialChargesList(list);
    } catch (err) {
      console.warn("Could not fetch special charges:", err);
      setSpecialChargesList([]);
    }
  };

  const handleClosePaymentModal = () => {
    setSelectedUserForPayment(null);
    setPaymentAlert(null);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!paymentAmount || Number(paymentAmount) <= 0) {
      setPaymentAlert({ type: "error", message: "Please enter a valid positive amount." });
      return;
    }

    setSubmittingPayment(true);
    setPaymentAlert(null);

    try {
      const payload = {
        user_id: selectedUserForPayment.id,
        member_id: selectedUserForPayment.member_id || undefined,
        amount: Number(paymentAmount),
        date: paymentDate,
        description: paymentDesc,
        transaction_id: paymentTxId || "CASH",
        building_id: selectedUserForPayment.flat?.building?.id || undefined,
        special_charge_id: paymentSpecialCharge ? Number(paymentSpecialCharge) : undefined,
      };

      await financeService.createIncome(payload);
      setPaymentAlert({
        type: "success",
        message: `✅ Payment of ₹${paymentAmount} successfully recorded for ${selectedUserForPayment.username}!`,
      });
      setTimeout(() => {
        handleClosePaymentModal();
      }, 1500);
    } catch (err) {
      console.error("Error recording on-behalf payment:", err);
      const errMsg = err.response?.data?.detail || err.response?.data?.error || "Failed to record payment. Please check inputs.";
      setPaymentAlert({ type: "error", message: `❌ ${errMsg}` });
    } finally {
      setSubmittingPayment(false);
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
            <p className="text-xs text-slate-500 mt-0.5">Manage residents, admins, roles and record offline cash payments on their behalf</p>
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
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleOpenPaymentModal(u)}
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs px-2.5 py-1 rounded border border-emerald-200 shadow-sm transition flex items-center gap-1"
                          title="Record offline/cash payment for this user"
                        >
                          💳 Make Payment
                        </button>
                        <button onClick={() => handleOpenDeleteModal(u)}
                          className="text-rose-600 hover:text-rose-800 font-semibold text-xs hover:underline transition">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MAKE PAYMENT MODAL */}
      {selectedUserForPayment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md p-6 space-y-4 relative animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 font-bold text-lg">
                  💳
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Make Payment For User</h3>
                  <p className="text-xs text-slate-500">Record cash/offline payment on behalf of resident</p>
                </div>
              </div>
              <button
                onClick={handleClosePaymentModal}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1 transition"
              >
                ✕
              </button>
            </div>

            {/* Target User Info Badge */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between text-xs">
              <div>
                <span className="font-semibold text-slate-900 block">{selectedUserForPayment.username}</span>
                <span className="text-slate-500">{selectedUserForPayment.email || "No email"}</span>
              </div>
              <div className="text-right">
                <span className="inline-block bg-sky-100 text-sky-800 font-medium px-2 py-0.5 rounded text-[11px]">
                  Flat: {selectedUserForPayment.flat?.number || "N/A"}
                </span>
                <span className="block text-[11px] text-slate-400 mt-0.5">
                  {selectedUserForPayment.flat?.building?.name || "No building"}
                </span>
              </div>
            </div>

            {/* Alert */}
            {paymentAlert && (
              <div className={`p-3 rounded-xl text-xs font-medium ${
                paymentAlert.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}>
                {paymentAlert.message}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handlePaymentSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="1"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="e.g. 2500"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Ref / Mode</label>
                  <input
                    type="text"
                    value={paymentTxId}
                    onChange={(e) => setPaymentTxId(e.target.value)}
                    placeholder="e.g. CASH / REC-01"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              {specialChargesList.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Special Charge (Optional)</label>
                  <select
                    value={paymentSpecialCharge}
                    onChange={(e) => setPaymentSpecialCharge(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="">None (Regular Maintenance / General)</option>
                    {specialChargesList.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.title} (₹{sc.amount_expected})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Description</label>
                <textarea
                  rows="2"
                  value={paymentDesc}
                  onChange={(e) => setPaymentDesc(e.target.value)}
                  placeholder="Add notes about cash collection..."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleClosePaymentModal}
                  disabled={submittingPayment}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submittingPayment ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Confirm Payment</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE USER CONFIRMATION MODAL */}
      {selectedUserForDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-md p-6 space-y-4 relative animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 font-bold text-xl">
                  ⚠️
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Delete User Account</h3>
                  <p className="text-xs text-rose-600 font-medium">Warning: Permanent Action!</p>
                </div>
              </div>
              <button
                onClick={handleCloseDeleteModal}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1 transition"
              >
                ✕
              </button>
            </div>

            {/* Target User Details Card */}
            <div className="bg-rose-50/50 border border-rose-100 rounded-xl p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Username:</span>
                <span className="font-bold text-slate-900">{selectedUserForDelete.username}</span>
              </div>
              {selectedUserForDelete.email && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Email:</span>
                  <span className="text-slate-700 font-mono">{selectedUserForDelete.email}</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Role:</span>
                <span className="capitalize font-semibold text-slate-800">{selectedUserForDelete.role}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Flat / Building:</span>
                <span className="text-slate-800 font-medium">
                  {selectedUserForDelete.flat
                    ? `${selectedUserForDelete.flat.number} (${selectedUserForDelete.flat.building?.name || ''})`
                    : 'No Flat Assigned'}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              All data associated with user <strong className="text-slate-900">{selectedUserForDelete.username}</strong> will be permanently deleted.
              To confirm, please type <strong className="text-rose-600 font-mono">DELETE</strong> in the input below:
            </p>

            {deleteError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-medium">
                ❌ {deleteError}
              </div>
            )}

            <form onSubmit={handleConfirmDelete} className="space-y-4">
              <div>
                <input
                  type="text"
                  autoFocus
                  value={deleteConfirmInput}
                  onChange={(e) => setDeleteConfirmInput(e.target.value)}
                  placeholder='Type "DELETE" to confirm'
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 placeholder:text-slate-400 placeholder:font-sans"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCloseDeleteModal}
                  disabled={deletingUser}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleteConfirmInput.trim() !== "DELETE" || deletingUser}
                  className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-rose-600"
                >
                  {deletingUser ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <span>Delete User</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminUserPanel;
