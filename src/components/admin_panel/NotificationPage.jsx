import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import societyService from "../../services/societyService";
import financeService from "../../services/financeService";
import useDataFetcher from "../../hooks/useDataFetcher";
import useToast from "../../hooks/useToast";
import LoadingSpinner from "../common/LoadingSpinner";

// Fetch function compatible with useDataFetcher
const fetchNotifications = (params) => societyService.getNotifications(params);

const NotificationPage = () => {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const {
    data: notifications,
    loading,
    error,
    hasMore,
    total,
    fetched,
    filters,
    setFilter,
    fetchData,
    loadMore,
  } = useDataFetcher(fetchNotifications, {
    limit: 10,
    autoFetch: false,                       // ← lazy: user must click Load
    initialFilters: { seen: undefined },    // default: show unseen first
  });

  const unreadCount = notifications.filter((n) => !n.seen).length;

  const handleViewDetails = async (notificationId) => {
    try {
      const detail = await societyService.getNotification(notificationId);
      setSelectedId(selectedId === notificationId ? null : notificationId);
      setSelectedDetail(detail);
    } catch {
      toast.error("Failed to load details.");
    }
  };

  const handleVerifyOrReject = async (type) => {
    if (!selectedDetail?.income?.id) return;
    const incomeId = selectedDetail.income.id;
    setActionLoading(true);
    try {
      if (type === "verify") {
        await financeService.verifyIncome(incomeId);
        toast.success("Payment verified successfully!");
      } else {
        await financeService.rejectIncome(incomeId);
        toast.warning("Payment marked as rejected.");
      }
      setSelectedDetail(null);
      setSelectedId(null);
      fetchData(); // refresh list to sync verified status
    } catch {
      toast.error(`Failed to ${type} payment.`);
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
      fraud:    "bg-rose-50 text-rose-700 border-rose-200",
    };
    const labels = { verified: "✓ Verified", fraud: "✕ Rejected" };
    const cls = styles[status] || "bg-amber-50 text-amber-700 border-amber-200";
    const label = labels[status] || "◷ Pending";
    return <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cls}`}>{label}</span>;
  };

  // ── Filter bar options ──────────────────────────────────────────────────────
  const statusOptions = [
    { value: "all",      label: "All" },
    { value: "unread",   label: "Unread" },
    { value: "pending",  label: "Pending Payment" },
    { value: "verified", label: "Verified" },
    { value: "fraud",    label: "Rejected" },
  ];

  // Map UI filter value to backend params
  const handleFilterChange = (value) => {
    if (value === "unread") {
      setFilter("seen", false);
    } else if (value === "all") {
      setFilter("seen", undefined);
    } else {
      // income__status filter — reset seen filter
      setFilter("income__status", value);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">

      {/* Header + Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            🔔 Notifications
            {unreadCount > 0 && (
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                {unreadCount} new
              </span>
            )}
            {fetched && total > 0 && (
              <span className="text-[10px] text-slate-400 font-normal">
                {notifications.length}/{total} loaded
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Payment verifications, audit alerts, and system updates
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            onChange={(e) => handleFilterChange(e.target.value)}
            className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-200"
          >
            {statusOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          {!fetched && (
            <button
              onClick={() => fetchData()}
              className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition"
            >
              📥 Load Notifications
            </button>
          )}
          {fetched && (
            <button
              onClick={() => fetchData()}
              className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition"
            >
              🔄 Refresh
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">
          ❌ {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="py-12 flex justify-center">
          <LoadingSpinner size="lg" label="Loading notifications..." />
        </div>
      )}

      {/* Not yet fetched — lazy prompt */}
      {!fetched && !loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <div className="text-4xl">🔔</div>
          <p className="text-slate-600 text-sm font-semibold">Notifications not loaded yet</p>
          <p className="text-slate-400 text-xs">Click "Load Notifications" to fetch your inbox (10 at a time)</p>
          <button
            onClick={() => fetchData()}
            className="mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm px-5 py-2.5 rounded-lg shadow-sm transition"
          >
            📥 Load Notifications
          </button>
        </div>
      )}

      {/* Empty state — fetched but empty */}
      {fetched && !loading && notifications.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <div className="text-3xl">📭</div>
          <p className="text-slate-500 text-sm">No notifications matching this filter.</p>
        </div>
      )}

      {/* Notification Cards */}
      {fetched && !loading && notifications.length > 0 && (
        <div className="space-y-3">
          {notifications.map((n) => {
            const isSelected = selectedId === n.id;
            const isUnread = !n.seen;
            const memberUsername =
              typeof n.income?.member === "object"
                ? n.income.member?.user?.username || "Unknown"
                : n.income?.member || "Unknown";
            const isFraud = n.income?.status === "fraud";
            const borderStyle = isFraud
              ? "border-l-4 border-l-rose-500 bg-rose-50/30 border-rose-200"
              : isUnread
              ? "border-l-4 border-l-sky-500 border-slate-200"
              : "border-slate-200";

            return (
              <div key={n.id} className={`bg-white border rounded-xl p-4 shadow-sm transition ${borderStyle}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 flex-1">
                    <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${isFraud ? "bg-rose-500 animate-pulse" : isUnread ? "bg-sky-500" : "bg-slate-300"}`} />
                    <div className="flex-1">
                      <p className={`text-sm font-semibold leading-snug ${isFraud ? "text-rose-900" : "text-slate-900"}`}>
                        {isFraud && "🚨 "}{n.message}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                        {new Date(n.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {n.income && getStatusBadge(n.income.status)}
                </div>

                {n.income && (
                  <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-500 mt-2 p-2 bg-slate-50 rounded-lg border border-slate-100">
                    <span>👤 <strong className="text-slate-700">{memberUsername}</strong></span>
                    <span>💳 ID: <strong className="text-sky-600 font-mono">#{n.income.id}</strong></span>
                  </div>
                )}

                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={() => handleViewDetails(n.id)}
                    className="text-xs font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-lg transition"
                  >
                    {isSelected ? "Hide" : "View Details"}
                  </button>
                  {!isUnread && <span className="text-[10px] text-slate-400">✓ Read</span>}
                </div>

                {/* Expanded Details */}
                {isSelected && selectedDetail && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-2 bg-slate-50 p-3 rounded-lg">
                    <p><strong>Notice:</strong> {selectedDetail.message}</p>
                    {selectedDetail.income ? (
                      <div className="space-y-2">
                        <p className="flex items-center gap-2">
                          <strong>Payment Status:</strong> {getStatusBadge(selectedDetail.income.status)}
                        </p>
                        {selectedDetail.income.payment_proof && (
                          <p>
                            <strong>Proof Attachment:</strong>{" "}
                            <a href={selectedDetail.income.payment_proof} target="_blank" rel="noopener noreferrer"
                              className="text-sky-600 underline font-semibold hover:text-sky-800">
                              📄 View Uploaded Document
                            </a>
                          </p>
                        )}
                        {isAdmin && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-1">Admin Audit Action:</span>
                            {selectedDetail.income.status !== "verified" && (
                              <button
                                onClick={() => handleVerifyOrReject("verify")}
                                disabled={actionLoading}
                                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold px-3 py-1 rounded-lg text-xs shadow-sm transition"
                              >
                                ✅ Approve & Verify
                              </button>
                            )}
                            {selectedDetail.income.status !== "fraud" && (
                              <button
                                onClick={() => handleVerifyOrReject("reject")}
                                disabled={actionLoading}
                                className="bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold px-3 py-1 rounded-lg text-xs shadow-sm transition"
                              >
                                ❌ Flag as Rejected
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-slate-400 text-xs">No associated payment log attached to this update.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Load More */}
          {hasMore && (
            <button
              onClick={loadMore}
              disabled={loading}
              className="w-full py-3 text-sm font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition disabled:opacity-50"
            >
              {loading ? "Loading..." : `⬇ Load More (${total - notifications.length} remaining)`}
            </button>
          )}
          {!hasMore && notifications.length > 0 && (
            <p className="text-center text-xs text-slate-400 py-2">All {total} notifications loaded</p>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationPage;
