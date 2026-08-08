import React from "react";
import societyService from "../../services/societyService";
import useDataFetcher from "../../hooks/useDataFetcher";
import useToast from "../../hooks/useToast";
import LoadingSpinner from "../common/LoadingSpinner";

const fetchAnnouncements = (params) => societyService.getAnnouncements(params);

const AnnouncementPageUser = () => {
  const { toast } = useToast();

  const { data: announcements, loading, error, hasMore, total, fetched, fetchData, loadMore } =
    useDataFetcher(fetchAnnouncements, { limit: 10, autoFetch: true });

  return (
    <div className="space-y-5 max-w-4xl mx-auto">

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            📢 Society Announcements
            {fetched && total > 0 && (
              <span className="text-[10px] text-slate-400 font-normal">{announcements.length}/{total}</span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Official notices, maintenance schedules, and community updates
          </p>
        </div>
        {fetched ? (
          <button onClick={() => fetchData()}
            className="text-xs font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-lg transition">
            🔄 Refresh
          </button>
        ) : (
          <button onClick={() => fetchData()}
            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition">
            📥 Load Announcements
          </button>
        )}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">❌ {error}</div>
      )}

      {loading && (
        <div className="py-12 flex justify-center">
          <LoadingSpinner size="lg" label="Loading announcements..." />
        </div>
      )}

      {/* Lazy state — not yet loaded */}
      {!fetched && !loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <div className="text-4xl">📢</div>
          <p className="text-slate-600 text-sm font-semibold">Announcements not loaded yet</p>
          <p className="text-slate-400 text-xs">Click the button above to fetch the latest notices</p>
        </div>
      )}

      {/* Empty state */}
      {fetched && !loading && announcements.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <div className="text-3xl">📭</div>
          <p className="text-slate-500 text-sm">No announcements published at this time.</p>
        </div>
      )}

      {/* Announcement cards */}
      {fetched && !loading && announcements.length > 0 && (
        <div className="space-y-3">
          {announcements.map((a) => {
            const isGlobal = !a.building;
            return (
              <div key={a.id}
                className={`bg-white border rounded-xl p-5 shadow-sm transition hover:shadow-md ${isGlobal ? "border-l-4 border-l-amber-400 border-slate-200" : "border-l-4 border-l-sky-400 border-slate-200"
                  }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm">{isGlobal ? "🌐" : "📌"}</span>
                    <h3 className="text-sm font-bold text-slate-900">{a.title}</h3>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      isGlobal
                        ? "bg-purple-50 text-purple-700 border-purple-200"
                        : "bg-blue-50 text-blue-700 border-blue-200"
                    }`}>
                      {isGlobal ? "👑 Super Admin (Global Notice)" : `🏢 Building Admin (${a.building?.name || 'Local Block'})`}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(a.created_at).toLocaleDateString()} · {new Date(a.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">{a.message}</p>
                <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-400">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                  <span>Verified Notice</span>
                  {a.building && <span className="ml-auto text-sky-600 font-semibold">Building Specific</span>}
                </div>
              </div>
            );
          })}

          {hasMore && (
            <button onClick={loadMore} disabled={loading}
              className="w-full py-3 text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition disabled:opacity-50">
              {loading ? "Loading..." : `⬇ Load More (${total - announcements.length} remaining)`}
            </button>
          )}
          {!hasMore && announcements.length > 0 && (
            <p className="text-center text-xs text-slate-400 py-2">All {total} announcements loaded</p>
          )}
        </div>
      )}
    </div>
  );
};

export default AnnouncementPageUser;
