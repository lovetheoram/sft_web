import React from "react";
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

  const handleStatusChange = async (id, newStatus) => {
    try {
      await societyService.updateComplaintStatus(id, newStatus);
      toast.success("Status updated.");
      fetchData(); // refresh list
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const statusOptions = [
    { value: "all",         label: "All Complaints" },
    { value: "open",        label: "Open" },
    { value: "in_progress", label: "In Progress" },
    { value: "resolved",    label: "Resolved" },
  ];

  const getStatusBadge = (status) => {
    const styles = {
      resolved:    "bg-emerald-50 text-emerald-700 border-emerald-200",
      in_progress: "bg-sky-50 text-sky-700 border-sky-200",
    };
    const labels = { resolved: "✓ Resolved", in_progress: "◷ In Progress" };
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
              ⚠️ Complaint Management
              {fetched && total > 0 && (
                <span className="text-xs text-slate-400 font-normal">{complaints.length}/{total}</span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Review and manage resident complaints</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.status || "all"}
              onChange={(e) => setFilter("status", e.target.value)}
              className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-sky-500"
            >
              {statusOptions.map(opt => (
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
        <div className="space-y-3">
          {complaints.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{c.subject}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    from <strong>{c.sender?.username || c.sender_name || "Unknown"}</strong>
                    {" · "}{new Date(c.created_at).toLocaleString()}
                  </p>
                </div>
                {getStatusBadge(c.status)}
              </div>

              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{c.description}</p>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-600">Update Status:</label>
                <select
                  className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-sky-500"
                  value={c.status}
                  onChange={(e) => handleStatusChange(c.id, e.target.value)}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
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
    </div>
  );
};

export default AdminComplaintPage;
