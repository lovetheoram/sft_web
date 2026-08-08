import React, { useState } from "react";
import societyService from "../../services/societyService";
import useDataFetcher from "../../hooks/useDataFetcher";
import useToast from "../../hooks/useToast";
import LoadingSpinner from "../common/LoadingSpinner";

const fetchComplaints = (params) => societyService.getComplaints(params);

const AdminComplaintPage = () => {
  const { toast } = useToast();

  const { data: complaints, loading, error, hasMore, total, fetched, filters, setFilter, fetchData, loadMore } =
    useDataFetcher(fetchComplaints, {
      limit: 10,
      autoFetch: false,
      initialFilters: { status: "all" },
    });

  const [activeRemarkId, setActiveRemarkId] = useState(null);
  const [remarkText, setRemarkText] = useState("");
  const [targetStatus, setTargetStatus] = useState("in_progress");
  const [replyTextMap, setReplyTextMap] = useState({});
  const [submittingReply, setSubmittingReply] = useState(false);

  const handleOpenRemarkModal = (c, newStatus) => {
    setActiveRemarkId(c.id);
    setTargetStatus(newStatus);
    setRemarkText(c.admin_remark || "");
  };

  const handleSaveStatusAndRemark = async () => {
    if (!activeRemarkId) return;
    try {
      await societyService.updateComplaint(activeRemarkId, {
        status: targetStatus,
        admin_remark: remarkText.trim(),
      });
      toast.success(`Ticket status updated to ${targetStatus.replace("_", " ")}.`);
      setActiveRemarkId(null);
      setRemarkText("");
      fetchData();
    } catch {
      toast.error("Failed to update complaint ticket.");
    }
  };

  const handleSendComment = async (complaintId) => {
    const text = (replyTextMap[complaintId] || "").trim();
    if (!text) return;
    setSubmittingReply(true);
    try {
      await societyService.addComplaintComment({
        complaint: complaintId,
        message: text,
      });
      toast.success("💬 Comment posted to ticket thread.");
      setReplyTextMap((prev) => ({ ...prev, [complaintId]: "" }));
      fetchData();
    } catch {
      toast.error("Failed to post comment.");
    } finally {
      setSubmittingReply(false);
    }
  };

  const statusOptions = [
    { value: "all",         label: "All Statuses" },
    { value: "open",        label: "Open" },
    { value: "in_progress", label: "On-Going / In Progress" },
    { value: "resolved",    label: "Resolved" },
    { value: "closed",      label: "Closed" },
    { value: "revoked",     label: "Revoked" },
  ];

  const getStatusBadge = (status) => {
    const styles = {
      resolved:    "bg-emerald-50 text-emerald-700 border-emerald-200",
      in_progress: "bg-sky-50 text-sky-700 border-sky-200",
      closed:      "bg-slate-100 text-slate-700 border-slate-300",
      revoked:     "bg-rose-50 text-rose-700 border-rose-200",
    };
    const labels = {
      resolved: "✓ Resolved",
      in_progress: "◷ On-Going",
      closed: "🔒 Closed",
      revoked: "✕ Revoked",
    };
    const cls = styles[status] || "bg-amber-50 text-amber-700 border-amber-200";
    const label = labels[status] || "● Open";
    return <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cls}`}>{label}</span>;
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header + Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              ⚠️ Complaint & Escalation Helpdesk
              {fetched && total > 0 && (
                <span className="text-xs text-slate-400 font-normal">{complaints.length}/{total}</span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Audit resident tickets, post official remarks, and track resolution threads</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.status || "all"}
              onChange={(e) => setFilter("status", e.target.value)}
              className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-sky-500 font-medium"
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {!fetched ? (
              <button onClick={() => fetchData()}
                className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition">
                📥 Load Complaints
              </button>
            ) : (
              <button onClick={() => fetchData()}
                className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition">
                🔄 Refresh
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">❌ {error}</div>
      )}

      {loading && (
        <div className="py-10 flex justify-center">
          <LoadingSpinner size="lg" label="Loading complaints..." />
        </div>
      )}

      {/* Lazy state */}
      {!fetched && !loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <div className="text-4xl">📬</div>
          <p className="text-slate-600 text-sm font-semibold">Complaints not loaded yet</p>
          <p className="text-slate-400 text-xs">Click "Load Complaints" to fetch resident submissions</p>
          <button onClick={() => fetchData()}
            className="mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm px-5 py-2.5 rounded-lg shadow-sm transition">
            📥 Load Complaints
          </button>
        </div>
      )}

      {/* Empty */}
      {fetched && !loading && complaints.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <div className="text-3xl mb-2">✅</div>
          <p className="text-slate-500 text-sm">No complaints for this filter.</p>
        </div>
      )}

      {/* Complaint Cards */}
      {fetched && !loading && complaints.length > 0 && (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-400">#{c.id}</span>
                    <h3 className="text-sm font-bold text-slate-900">{c.subject}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Filed by <strong>{c.sender?.username || c.sender_name || "Resident"}</strong>
                    {" · "}{new Date(c.created_at).toLocaleString()}
                  </p>
                </div>
                {getStatusBadge(c.status)}
              </div>

              <div className="space-y-2">
                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {c.description}
                </p>

                {c.admin_remark && (
                  <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 text-xs space-y-1">
                    <span className="font-bold text-amber-900 flex items-center gap-1">
                      📌 Admin Resolution Remark:
                    </span>
                    <p className="text-amber-800 leading-relaxed">{c.admin_remark}</p>
                  </div>
                )}
              </div>

              {/* Status Update Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-700">Set Ticket Status:</label>
                  <select
                    className="bg-white border border-slate-300 text-slate-800 text-xs rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-sky-500 font-semibold"
                    value={c.status}
                    onChange={(e) => handleOpenRemarkModal(c, e.target.value)}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">On-Going / In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <button
                  onClick={() => handleOpenRemarkModal(c, c.status)}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-xl transition"
                >
                  📝 Edit Remark
                </button>
              </div>

              {/* Threaded Comments / Conversation Messages */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  💬 Ticket Conversation Thread ({c.comments?.length || 0})
                </h4>

                {c.comments && c.comments.length > 0 && (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {c.comments.map((cm) => (
                      <div
                        key={cm.id}
                        className={`p-2.5 rounded-xl text-xs space-y-1 ${
                          cm.sender?.id === c.sender?.id
                            ? "bg-slate-100 text-slate-800 ml-4"
                            : "bg-sky-50/80 border border-sky-100 text-sky-900 mr-4"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                          <span>{cm.sender?.username || "User"}</span>
                          <span className="font-mono">{new Date(cm.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="leading-relaxed">{cm.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reply Input */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Type a follow-up reply or message..."
                    value={replyTextMap[c.id] || ""}
                    onChange={(e) => setReplyTextMap({ ...replyTextMap, [c.id]: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSendComment(c.id); }}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                  <button
                    onClick={() => handleSendComment(c.id)}
                    disabled={submittingReply || !replyTextMap[c.id]?.trim()}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 rounded-xl shadow-xs transition disabled:opacity-40"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          ))}

          {hasMore && (
            <button onClick={loadMore} disabled={loading}
              className="w-full py-3 text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition disabled:opacity-50">
              {loading ? "Loading..." : `⬇ Load More (${total - complaints.length} remaining)`}
            </button>
          )}
          {!hasMore && complaints.length > 0 && (
            <p className="text-center text-xs text-slate-400 py-2">All {total} complaints loaded</p>
          )}
        </div>
      )}

      {/* Admin Status & Remark Modal */}
      {activeRemarkId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md p-6 space-y-4 relative animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Update Ticket #{activeRemarkId}</h3>
              <button onClick={() => setActiveRemarkId(null)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ticket Status</label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:border-sky-500"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">On-Going / In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Official Admin Remark / Note</label>
                <textarea
                  rows="4"
                  placeholder="Explain steps taken or resolution status (e.g., Plumber dispatched for Saturday 4 PM)..."
                  value={remarkText}
                  onChange={(e) => setRemarkText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setActiveRemarkId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveStatusAndRemark}
                className="px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-xs transition"
              >
                Save Ticket Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminComplaintPage;
