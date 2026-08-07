import React, { useState } from "react";
import societyService from "../../services/societyService";
import useDataFetcher from "../../hooks/useDataFetcher";
import useToast from "../../hooks/useToast";
import LoadingSpinner from "../common/LoadingSpinner";

const fetchAnnouncements = (params) => societyService.getAnnouncements(params);

const AnnouncementPage = () => {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);

  const { data: announcements, loading, error, hasMore, total, fetched, fetchData, loadMore } =
    useDataFetcher(fetchAnnouncements, { limit: 10, autoFetch: true }); // admins: auto-load

  const handleCreate = async () => {
    if (!title.trim() || !message.trim()) return;
    setSubmitting(true);
    try {
      await societyService.createAnnouncement({ title: title.trim(), message: message.trim() });
      toast.success("Announcement posted.");
      setTitle("");
      setMessage("");
      fetchData();
    } catch {
      toast.error("Failed to post. Check your permissions.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this announcement?")) return;
    try {
      await societyService.deleteAnnouncement(id);
      toast.success("Announcement deleted.");
      fetchData();
    } catch {
      toast.error("Delete failed.");
    }
  };

  const openEdit = (a) => {
    setEditId(a.id);
    setEditTitle(a.title);
    setEditMessage(a.message);
    setEditMode(true);
  };

  const handleEditSave = async () => {
    setEditSubmitting(true);
    try {
      await societyService.updateAnnouncement(editId, {
        title: editTitle.trim(),
        message: editMessage.trim(),
      });
      toast.success("Announcement updated.");
      setEditMode(false);
      fetchData();
    } catch {
      toast.error("Update failed.");
    } finally {
      setEditSubmitting(false);
    }
  };

  const inputCls = "w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition";

  return (
    <div className="space-y-5 max-w-4xl mx-auto">

      {/* Create Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          📢 Post New Announcement
        </h2>
        <input
          type="text"
          placeholder="Title"
          className={inputCls}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          placeholder="Message"
          className={inputCls}
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button
          onClick={handleCreate}
          disabled={submitting || !title.trim() || !message.trim()}
          className="bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-semibold text-sm px-5 py-2.5 rounded-lg shadow-sm transition"
        >
          {submitting ? "Posting..." : "📤 Post Announcement"}
        </button>
      </div>

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Published Announcements
            {fetched && <span className="ml-2 text-xs text-slate-400 font-normal">{announcements.length}/{total}</span>}
          </h3>
        </div>
        <button
          onClick={() => fetchData()}
          className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg transition"
        >
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">❌ {error}</div>
      )}

      {loading && <div className="py-10 flex justify-center"><LoadingSpinner size="lg" label="Loading announcements..." /></div>}

      {fetched && !loading && announcements.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <div className="text-3xl mb-2">📭</div>
          <p className="text-slate-500 text-sm">No announcements yet.</p>
        </div>
      )}

      {fetched && !loading && announcements.length > 0 && (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <h4 className="text-sm font-bold text-slate-900">{a.title}</h4>
                <span className="text-[10px] text-slate-400 font-mono">
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{a.message}</p>
              {a.building === null && (
                <span className="mt-2 inline-block text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">🌐 Global</span>
              )}
              <div className="flex gap-2 mt-3 justify-end">
                <button onClick={() => openEdit(a)}
                  className="text-xs bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg transition font-semibold">
                  ✏️ Edit
                </button>
                <button onClick={() => handleDelete(a.id)}
                  className="text-xs bg-rose-500 hover:bg-rose-600 text-white px-3 py-1.5 rounded-lg transition font-semibold">
                  🗑️ Delete
                </button>
              </div>
            </div>
          ))}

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

      {/* Edit Modal */}
      {editMode && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl shadow-xl max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-slate-900">Edit Announcement</h3>
            <input
              type="text"
              className={inputCls}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
            <textarea
              className={inputCls}
              rows={4}
              value={editMessage}
              onChange={(e) => setEditMessage(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditMode(false)}
                className="text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2 rounded-lg transition">
                Cancel
              </button>
              <button onClick={handleEditSave} disabled={editSubmitting}
                className="text-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-lg transition">
                {editSubmitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnnouncementPage;
