import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import apiClient from "../../services/api";
import societyService from "../../services/societyService";
import useDataFetcher from "../../hooks/useDataFetcher";
import useToast from "../../hooks/useToast";
import LoadingSpinner from "../common/LoadingSpinner";

const ComplaintForm = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [recipients, setRecipients] = useState([]);
  const [selectedRecipient, setSelectedRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Lazy-loaded "My Complaints" list using centralized hook
  const fetchMyComplaints = (params) => societyService.getComplaints(params);
  const {
    data: myComplaints,
    loading: complaintsLoading,
    hasMore: complaintsHasMore,
    total: complaintsTotal,
    fetched: complaintsFetched,
    fetchData: loadMyComplaints,
    loadMore: loadMoreComplaints,
  } = useDataFetcher(fetchMyComplaints, { limit: 10, autoFetch: false });

  useEffect(() => { fetchRecipientsAndComplaints(); }, []);

  const fetchRecipientsAndComplaints = async () => {
    setLoading(true);
    try {
      const [buildingAdminRes, superAdminsRes] = await Promise.all([
        apiClient.get("/buildingadmin/").catch(() => ({ data: null })),
        apiClient.get("/superadmin/").catch(() => ({ data: null })),
      ]);

      const buildingAdmins = buildingAdminRes?.data
        ? Array.isArray(buildingAdminRes.data) ? buildingAdminRes.data : [buildingAdminRes.data]
        : [];
      const superAdmins = superAdminsRes?.data
        ? Array.isArray(superAdminsRes.data) ? superAdminsRes.data : [superAdminsRes.data]
        : [];

      const recipientMap = new Map();
      [...superAdmins, ...buildingAdmins].forEach((r) => {
        if (r && r.id) recipientMap.set(r.id, r);
      });
      setRecipients(Array.from(recipientMap.values()).filter((r) => r.id !== user?.id));
    } catch (err) {
      console.error("Error loading recipients", err);
      toast.error("Failed to load complaint recipients.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRecipient || !subject.trim() || !description.trim()) {
      toast.warning("Please fill in all fields.");
      return;
    }
    setSubmitting(true);
    try {
      await societyService.createComplaint({
        recipient: selectedRecipient,
        subject: subject.trim(),
        description: description.trim(),
      });
      toast.success("Complaint filed successfully!");
      setSubject("");
      setDescription("");
      setSelectedRecipient("");
      // Refresh my complaints list using the hook
      loadMyComplaints();
    } catch (err) {
      console.error("Complaint error", err);
      const msg = err?.response?.data?.detail || err?.response?.data?.recipient?.[0] || "Failed to submit complaint.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const [replyTextMap, setReplyTextMap] = useState({});
  const [submittingReply, setSubmittingReply] = useState(false);

  const handleStatusBadge = (status) => {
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

  const handleUpdateTicketStatus = async (complaintId, newStatus) => {
    try {
      await societyService.updateComplaint(complaintId, { status: newStatus });
      toast.success(`Ticket marked as ${newStatus}.`);
      loadMyComplaints();
    } catch {
      toast.error(`Failed to mark ticket as ${newStatus}.`);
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
      toast.success("💬 Message posted to ticket thread.");
      setReplyTextMap((prev) => ({ ...prev, [complaintId]: "" }));
      loadMyComplaints();
    } catch {
      toast.error("Failed to post message.");
    } finally {
      setSubmittingReply(false);
    }
  };

  const inputCls = "w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition";

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Submit Complaint Card */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">⚠️ Log a New Complaint Ticket</h2>
          <p className="text-xs text-slate-500 mt-0.5">Route your issue directly to society management</p>
        </div>

        {loading ? (
          <div className="py-6 flex justify-center">
            <LoadingSpinner size="md" label="Loading..." />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Target Recipient Admin *</label>
              <select
                id="complaint-recipient-select"
                className={inputCls}
                value={selectedRecipient}
                onChange={(e) => setSelectedRecipient(e.target.value)}
              >
                <option value="">Select admin recipient...</option>
                {recipients.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.flat ? "🏢 Building Admin" : "👑 Super Admin (Global Escalate)"} — {r.first_name ? `${r.first_name} ${r.last_name || ""}` : r.username}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subject *</label>
              <input
                id="complaint-subject-input"
                type="text"
                className={inputCls}
                placeholder="e.g. Water seepage in Unit 402"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Description *</label>
              <textarea
                id="complaint-description-textarea"
                rows={3}
                className={inputCls}
                placeholder="Describe the issue in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <button
              id="complaint-submit-btn"
              type="submit"
              disabled={submitting}
              className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-semibold text-sm py-2.5 rounded-lg shadow-sm transition"
            >
              {submitting ? "Submitting..." : "Submit Complaint Ticket"}
            </button>
          </form>
        )}
      </div>

      {/* My Complaints — Lazy Loaded */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900">
            📋 My Complaint History & Threaded Tickets
            {complaintsFetched && (
              <span className="ml-2 text-xs text-slate-400 font-normal">{myComplaints.length}/{complaintsTotal}</span>
            )}
          </h3>
          {!complaintsFetched ? (
            <button onClick={() => loadMyComplaints()}
              className="text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-lg hover:bg-sky-100 transition">
              📥 Load History
            </button>
          ) : (
            <button onClick={() => loadMyComplaints()}
              className="text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition">
              🔄 Refresh
            </button>
          )}
        </div>

        {complaintsLoading && (
          <div className="py-4 flex justify-center"><LoadingSpinner size="sm" label="Loading..." /></div>
        )}

        {!complaintsFetched && !complaintsLoading && (
          <p className="text-slate-400 text-xs text-center py-4">Click "Load History" to view your complaint history</p>
        )}

        {complaintsFetched && !complaintsLoading && myComplaints.length === 0 && (
          <p className="text-slate-400 text-xs text-center py-4">No complaints filed yet.</p>
        )}

        {complaintsFetched && myComplaints.length > 0 && (
          <div className="space-y-4">
            {myComplaints.map((c) => (
              <div key={c.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200/60 pb-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-mono font-bold text-slate-400">#{c.id}</span>
                      <h4 className="text-sm font-bold text-slate-900">{c.subject}</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(c.created_at).toLocaleString()}
                    </p>
                  </div>
                  {handleStatusBadge(c.status)}
                </div>

                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{c.description}</p>

                {c.admin_remark && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-1">
                    <span className="font-bold text-amber-900 flex items-center gap-1">
                      📌 Admin Resolution Remark:
                    </span>
                    <p className="text-amber-800 leading-relaxed">{c.admin_remark}</p>
                  </div>
                )}

                {/* Ticket Actions — Reopen / Revoke */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/60 text-xs">
                  { (c.status === 'open' || c.status === 'in_progress') && (
                    <button
                      onClick={() => handleUpdateTicketStatus(c.id, 'revoked')}
                      className="px-3 py-1 text-rose-600 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 font-semibold transition"
                    >
                      ✕ Revoke Ticket
                    </button>
                  )}
                  { (c.status === 'resolved' || c.status === 'closed' || c.status === 'revoked') && (
                    <button
                      onClick={() => handleUpdateTicketStatus(c.id, 'open')}
                      className="px-3 py-1 text-sky-700 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 font-semibold transition flex items-center gap-1"
                    >
                      🔄 Reopen Ticket
                    </button>
                  )}
                </div>

                {/* Threaded Conversation Messages */}
                <div className="pt-2 border-t border-slate-200/60 space-y-2">
                  <h5 className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                    💬 Ticket Discussion ({c.comments?.length || 0})
                  </h5>

                  {c.comments && c.comments.length > 0 && (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {c.comments.map((cm) => (
                        <div
                          key={cm.id}
                          className={`p-2 rounded-lg text-xs space-y-0.5 ${
                            cm.sender?.id === user?.id
                              ? "bg-sky-100/70 text-sky-900 ml-3"
                              : "bg-white border border-slate-200 text-slate-800 mr-3"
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
                      placeholder="Type a follow-up message..."
                      value={replyTextMap[c.id] || ""}
                      onChange={(e) => setReplyTextMap({ ...replyTextMap, [c.id]: e.target.value })}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleSendComment(c.id); }}
                      className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                    />
                    <button
                      onClick={() => handleSendComment(c.id)}
                      disabled={submittingReply || !replyTextMap[c.id]?.trim()}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-xs transition disabled:opacity-40"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {complaintsHasMore && (
              <button onClick={loadMoreComplaints} disabled={complaintsLoading}
                className="w-full py-2.5 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition disabled:opacity-50">
                {complaintsLoading ? "Loading..." : `⬇ Load More (${complaintsTotal - myComplaints.length} remaining)`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ComplaintForm;
