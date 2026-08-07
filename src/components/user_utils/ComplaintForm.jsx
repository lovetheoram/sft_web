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
      [...buildingAdmins, ...superAdmins].forEach((r) => {
        if (r && r.id) recipientMap.set(r.id, r);
      });
      setRecipients(Array.from(recipientMap.values()));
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

  const getStatusBadge = (status) => {
    const styles = {
      resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
      in_progress: "bg-sky-50 text-sky-700 border-sky-200",
    };
    const labels = { resolved: "✓ Resolved", in_progress: "◷ In Progress" };
    const cls = styles[status] || "bg-amber-50 text-amber-700 border-amber-200";
    const label = labels[status] || "● Open";
    return (
      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cls}`}>
        {label}
      </span>
    );
  };

  const inputCls = "w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">

      {/* Complaint Form Card */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            ⚠️ Submit a Complaint
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Report issues directly to your building admin or super admin
          </p>
        </div>

        {loading ? (
          <div className="py-6 flex justify-center">
            <LoadingSpinner size="md" label="Loading..." />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Recipient *</label>
              <select
                id="complaint-recipient-select"
                className={inputCls}
                value={selectedRecipient}
                onChange={(e) => setSelectedRecipient(e.target.value)}
              >
                <option value="">Select admin recipient...</option>
                {recipients.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.first_name ? `${r.first_name} ${r.last_name || ""}` : r.username} ({r.flat ? "Building Admin" : "Super Admin"})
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
              {submitting ? "Submitting..." : "File Complaint"}
            </button>
          </form>
        )}
      </div>

      {/* My Complaints — Lazy Loaded */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900">
            📋 My Complaints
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
          <div className="space-y-3">
            {myComplaints.map((c) => (
              <div key={c.id} className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">{c.subject}</h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{c.description}</p>
                  </div>
                  {getStatusBadge(c.status)}
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1.5 border-t border-slate-200">
                  <span>Filed by: <strong className="text-slate-600">{user?.first_name || user?.username}</strong></span>
                  <span>ID: <strong className="font-mono text-sky-600">#{c.id}</strong></span>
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
