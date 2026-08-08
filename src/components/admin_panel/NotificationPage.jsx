import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import societyService from "../../services/societyService";
import financeService from "../../services/financeService";
import useToast from "../../hooks/useToast";
import LoadingSpinner from "../common/LoadingSpinner";
import CreateComplaintModal from "../common/CreateComplaintModal";
import CreateAnnouncementModal from "../common/CreateAnnouncementModal";

const NotificationPage = () => {
  const { isAdmin } = useAuth();
  const { toast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedId, setSelectedId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Modals
  const [isComplaintModalOpen, setIsComplaintModalOpen] = useState(false);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const loadNotificationsData = async (page = 1, overrideFilters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const activeStatus = overrideFilters.status !== undefined ? overrideFilters.status : statusFilter;
      const params = {
        limit: 10,
        offset: (page - 1) * 10,
      };

      if (activeStatus === "unread") {
        params.seen = false;
      } else if (activeStatus !== "all") {
        params.income__status = activeStatus;
      }

      const res = await societyService.getNotifications(params);

      if (res && Array.isArray(res.results)) {
        setNotifications(res.results);
        setTotalCount(res.count || res.results.length);
      } else if (Array.isArray(res)) {
        setNotifications(res);
        setTotalCount(res.length);
      } else {
        setNotifications([]);
        setTotalCount(0);
      }
      setCurrentPage(page);
    } catch (err) {
      console.error("Failed to load notifications", err);
      setError("Failed to load notifications inbox.");
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch notifications on mount
  useEffect(() => {
    loadNotificationsData(1);
  }, []);

  const handleFilterChange = (val) => {
    setStatusFilter(val);
    loadNotificationsData(1, { status: val });
  };

  const handleViewDetails = async (notificationId) => {
    try {
      const detail = await societyService.getNotification(notificationId);
      setSelectedId(selectedId === notificationId ? null : notificationId);
      setSelectedDetail(detail);
    } catch {
      toast.error("Failed to load notification details.");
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
      loadNotificationsData(currentPage);
    } catch {
      toast.error(`Failed to ${type} payment.`);
    } finally {
      setActionLoading(false);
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

  // Instant client-side search filtering across message, member, transaction id, date
  const filteredNotifications = useMemo(() => {
    if (!searchQuery.trim()) return notifications;
    const q = searchQuery.toLowerCase().trim();
    return notifications.filter((n) => {
      const msgMatch = (n.message || '').toLowerCase().includes(q);
      const memberMatch = (typeof n.income?.member === 'object' ? n.income.member?.user?.username : '').toLowerCase().includes(q);
      const txnMatch = String(n.income?.id || '').includes(q);
      const dateMatch = new Date(n.created_at).toLocaleDateString().includes(q);
      return msgMatch || memberMatch || txnMatch || dateMatch;
    });
  }, [notifications, searchQuery]);

  const unreadCount = notifications.filter((n) => !n.seen).length;
  const totalPages = Math.max(1, Math.ceil(totalCount / 10));

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Top Main Page Header Bar with Top-Right Action Buttons */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              🔔 Notifications & Activity Feed
              {unreadCount > 0 && (
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                  {unreadCount} unread
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Complaint ticket updates, payment audit alerts, and society broadcasts
            </p>
          </div>

          {/* Top-Right Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto">
            <button
              onClick={() => setIsComplaintModalOpen(true)}
              className="flex-1 sm:flex-none bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition shadow-xs flex items-center justify-center gap-1.5"
              title="File a new complaint ticket"
            >
              ⚠️ File Complaint
            </button>

            {isAdmin && (
              <button
                onClick={() => setIsAnnouncementModalOpen(true)}
                className="flex-1 sm:flex-none bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition shadow-xs flex items-center justify-center gap-1.5"
                title="Create a new announcement notice"
              >
                📢 Create Announcement
              </button>
            )}
          </div>
        </div>

        {/* Toolbar — Search Input + Filter Dropdown + Refresh */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search notifications by keyword, date, or Txn ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 pl-9 text-xs text-slate-900 focus:outline-none focus:border-sky-500 focus:bg-white transition"
            />
            <span className="absolute left-3 top-2.5 text-slate-400 text-xs">🔍</span>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => handleFilterChange(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-sky-500 font-semibold"
            >
              <option value="all">All Alerts</option>
              <option value="unread">📬 Unread Only</option>
              <option value="verified">✓ Verified</option>
              <option value="fraud">✕ Rejected</option>
            </select>

            <button
              onClick={() => loadNotificationsData(currentPage)}
              disabled={loading}
              className="p-2 text-slate-500 hover:text-sky-700 bg-slate-50 hover:bg-sky-50 border border-slate-200 rounded-xl transition disabled:opacity-50"
              title="Refresh stream"
            >
              🔄
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">
          ❌ {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <LoadingSpinner size="md" label="Loading notifications..." />
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <div className="text-3xl">📭</div>
          <p className="text-slate-600 text-sm font-semibold">No notifications match your current filter.</p>
          <p className="text-slate-400 text-xs">All clear! New alerts will automatically show up here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((n) => {
            const isSelected = selectedId === n.id;
            const isUnread = !n.seen;
            const memberUsername =
              typeof n.income?.member === "object"
                ? n.income.member?.user?.username || "Resident"
                : n.income?.member || "Resident";
            const isFraud = n.income?.status === "fraud";
            const borderStyle = isFraud
              ? "border-l-4 border-l-rose-500 bg-rose-50/30 border-rose-200"
              : isUnread
                ? "border-l-4 border-l-sky-500 border-slate-200"
                : "border-slate-200";

            return (
              <div key={n.id} className={`bg-white border rounded-2xl p-4 shadow-sm transition hover:shadow-md ${borderStyle}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 flex-1">
                    <span className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 ${isFraud ? "bg-rose-500 animate-pulse" : isUnread ? "bg-sky-500" : "bg-slate-300"}`} />
                    <div className="flex-1">
                      <p className={`text-xs sm:text-sm font-semibold leading-relaxed ${isFraud ? "text-rose-900" : "text-slate-900"}`}>
                        {n.message}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1 font-mono">
                        {new Date(n.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {n.income && getStatusBadge(n.income.status)}
                </div>

                {n.income && (
                  <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-500 mt-2.5 p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <span>👤 <strong className="text-slate-700">{memberUsername}</strong></span>
                    <span>💳 Txn ID: <strong className="text-sky-600 font-mono">#{n.income.id}</strong></span>
                    <span>Amount: <strong className="text-emerald-700 font-mono">₹{n.income.amount}</strong></span>
                  </div>
                )}

                {n.complaint && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600 mt-2.5 p-2.5 bg-amber-50/60 rounded-xl border border-amber-200/70">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-amber-900">🎟️ Ticket #{n.complaint.id}:</span>
                      <strong className="text-slate-900 font-semibold">{n.complaint.subject}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">From: <strong>{n.complaint.sender?.username || 'Resident'}</strong></span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-amber-200 text-amber-800">
                        {n.complaint.status_display || n.complaint.status}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={() => handleViewDetails(n.id)}
                    className="text-xs font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-xl transition"
                  >
                    {isSelected ? "Hide Details" : "View Details"}
                  </button>
                  {!isUnread && <span className="text-[10px] text-slate-400 font-medium">✓ Read</span>}
                </div>

                {/* Expanded Details */}
                {isSelected && selectedDetail && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-3 bg-slate-50/80 p-3.5 rounded-xl">
                    <p><strong>Message:</strong> {selectedDetail.message}</p>
                    
                    {selectedDetail.complaint ? (
                      <div className="space-y-3 bg-white p-3 rounded-xl border border-slate-200/80">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                          <div>
                            <span className="text-[10px] font-mono text-slate-400">Ticket #{selectedDetail.complaint.id}</span>
                            <h4 className="text-xs font-bold text-slate-900">{selectedDetail.complaint.subject}</h4>
                          </div>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-300">
                            Status: {selectedDetail.complaint.status_display || selectedDetail.complaint.status}
                          </span>
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Detailed Issue Description:</span>
                          <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            {selectedDetail.complaint.description}
                          </p>
                        </div>

                        {selectedDetail.complaint.admin_remark && (
                          <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-lg text-xs space-y-0.5">
                            <span className="font-bold text-amber-900">📌 Admin Remark:</span>
                            <p className="text-amber-800">{selectedDetail.complaint.admin_remark}</p>
                          </div>
                        )}

                        {/* Recent Comments */}
                        {selectedDetail.complaint.comments && selectedDetail.complaint.comments.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Recent Ticket Messages:</span>
                            <div className="space-y-1 max-h-32 overflow-y-auto">
                              {selectedDetail.complaint.comments.map((cm) => (
                                <div key={cm.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                                    <span>{cm.sender?.username || "User"}</span>
                                    <span>{new Date(cm.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  </div>
                                  <p className="text-slate-800">{cm.message}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : selectedDetail.income ? (
                      <div className="space-y-2">
                        <p className="flex items-center gap-2">
                          <strong>Payment Status:</strong> {getStatusBadge(selectedDetail.income.status)}
                        </p>
                        {selectedDetail.income.payment_proof && (
                          <p>
                            <strong>Proof Attachment:</strong>{" "}
                            <a href={selectedDetail.income.payment_proof} target="_blank" rel="noopener noreferrer"
                              className="text-sky-600 underline font-semibold hover:text-sky-800">
                              📄 View Document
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
                      <p className="text-slate-400 text-xs">System Alert / Update Notice.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Standard Page-by-Page Pagination Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200 text-xs">
            <div className="text-slate-500 font-medium">
              Showing <span className="font-semibold text-slate-800">{totalCount > 0 ? (currentPage - 1) * 10 + 1 : 0}</span> to{" "}
              <span className="font-semibold text-slate-800">{Math.min(currentPage * 10, totalCount)}</span> of{" "}
              <span className="font-semibold text-slate-800">{totalCount}</span> entries
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => loadNotificationsData(currentPage - 1)}
                disabled={currentPage === 1 || loading}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                ← Previous
              </button>

              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-bold font-mono">
                Page {currentPage} of {totalPages}
              </span>

              <button
                onClick={() => loadNotificationsData(currentPage + 1)}
                disabled={currentPage >= totalPages || loading}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateComplaintModal
        isOpen={isComplaintModalOpen}
        onClose={() => setIsComplaintModalOpen(false)}
        onSuccess={() => loadNotificationsData(1)}
      />

      <CreateAnnouncementModal
        isOpen={isAnnouncementModalOpen}
        onClose={() => setIsAnnouncementModalOpen(false)}
        onSuccess={() => loadNotificationsData(1)}
      />
    </div>
  );
};

export default NotificationPage;
