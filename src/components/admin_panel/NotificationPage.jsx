import React, { useEffect, useState } from "react";
import societyService from "../../services/societyService";
import financeService from "../../services/financeService";
import useToast from "../../hooks/useToast";
import LoadingSpinner from "../common/LoadingSpinner";

const NotificationPage = () => {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const response = await societyService.getNotifications();
      const list = Array.isArray(response)
        ? response
        : response?.results && Array.isArray(response.results)
        ? response.results
        : [];
      setNotifications(list);
    } catch (err) {
      console.error("Error fetching notifications", err);
      toast.error("Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const handleViewDetails = async (notificationId) => {
    try {
      const detail = await societyService.getNotification(notificationId);
      setSelectedId(selectedId === notificationId ? null : notificationId);
      setSelectedDetail(detail);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, seen: true } : n))
      );
    } catch (err) {
      console.error("Error retrieving notification", err);
      toast.error("Failed to load details.");
    }
  };

  const handleVerifyOrReject = async (type) => {
    if (!selectedDetail?.income?.id) return;
    const incomeId = selectedDetail.income.id;
    try {
      if (type === "verify") {
        await financeService.verifyIncome(incomeId);
        toast.success("Payment verified!");
      } else {
        await financeService.rejectIncome(incomeId);
        toast.warning("Payment rejected.");
      }
      setSelectedDetail(null);
      setSelectedId(null);
      fetchNotifications();
    } catch (err) {
      console.error(`Error during ${type}`, err);
      toast.error(`Failed to ${type} payment.`);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
      fraud: "bg-rose-50 text-rose-700 border-rose-200",
    };
    const labels = { verified: "✓ Verified", fraud: "✕ Rejected" };
    const cls = styles[status] || "bg-amber-50 text-amber-700 border-amber-200";
    const label = labels[status] || "◷ Pending";
    return <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cls}`}>{label}</span>;
  };

  const filtered = notifications.filter((n) => {
    if (filterStatus === "all") return true;
    if (filterStatus === "unread") return !n.seen;
    if (filterStatus === "read") return n.seen;
    return n.income?.status === filterStatus;
  });

  const unreadCount = notifications.filter((n) => !n.seen).length;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">

      {/* Header + Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            🔔 Notifications
            {unreadCount > 0 && (
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Payment verifications, audit alerts, and system updates</p>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-200"
        >
          <option value="all">All</option>
          <option value="unread">Unread</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="fraud">Rejected</option>
        </select>
      </div>

      {loading && (
        <div className="py-12 flex justify-center">
          <LoadingSpinner size="lg" label="Loading notifications..." />
        </div>
      )}

      {!loading && (
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <div className="text-3xl">📭</div>
              <p className="text-slate-500 text-sm">No notifications matching filter.</p>
            </div>
          ) : (
            filtered.map((n) => {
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
                <div
                  key={n.id}
                  className={`bg-white border rounded-xl p-4 shadow-sm transition ${borderStyle}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 flex-1">
                      <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${isFraud ? "bg-rose-500 animate-pulse" : isUnread ? "bg-sky-500" : "bg-slate-300"}`} />
                      <div className="flex-1">
                        <p className={`text-sm font-semibold leading-snug ${isFraud ? "text-rose-900 font-bold" : "text-slate-900"}`}>
                          {isFraud && "🚨 "}
                          {n.message}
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
                      <span>💰 ID: <strong className="text-sky-600 font-mono">#{n.income.id}</strong></span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() => handleViewDetails(n.id)}
                      className="text-xs font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-lg transition"
                    >
                      {isSelected ? "Hide" : "View Details"}
                    </button>
                    {!isUnread && (
                      <span className="text-[10px] text-slate-400">✓ Read</span>
                    )}
                  </div>

                  {/* Expanded Details */}
                  {isSelected && selectedDetail && (
                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-2 bg-slate-50 p-3 rounded-lg">
                      <p><strong>Notice:</strong> {selectedDetail.message}</p>

                      {selectedDetail.income ? (
                        <div className="space-y-2">
                          <p><strong>Status:</strong> {getStatusBadge(selectedDetail.income.status)}</p>

                          {selectedDetail.income.payment_proof && (
                            <p>
                              <strong>Proof:</strong>{" "}
                              <a
                                href={selectedDetail.income.payment_proof}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sky-600 underline font-semibold hover:text-sky-800"
                              >
                                📄 View File
                              </a>
                            </p>
                          )}

                          {selectedDetail.income.status === "pending" && (
                            <div className="flex gap-2 pt-2 border-t border-slate-200">
                              <button
                                onClick={() => handleVerifyOrReject("verify")}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-1.5 rounded-lg text-xs shadow-sm transition"
                              >
                                ✅ Verify
                              </button>
                              <button
                                onClick={() => handleVerifyOrReject("reject")}
                                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold px-4 py-1.5 rounded-lg text-xs shadow-sm transition"
                              >
                                ❌ Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-rose-500">No associated income record.</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationPage;
