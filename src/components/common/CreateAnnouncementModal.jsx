import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import societyService from "../../services/societyService";
import buildingService from "../../services/buildingService";
import useToast from "../../hooks/useToast";

const CreateAnnouncementModal = ({ isOpen, onClose, onSuccess }) => {
  const { isSuperAdmin, isBuildingAdmin } = useAuth();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("general");
  const [message, setMessage] = useState("");
  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !isSuperAdmin) return;
    const fetchBuildings = async () => {
      try {
        const list = await buildingService.getBuildings();
        if (Array.isArray(list) && list.length > 0) {
          setBuildings(list);
          setSelectedBuildingId(list[0].id);
        }
      } catch (err) {
        console.error("Failed to load buildings", err);
      }
    };
    fetchBuildings();
  }, [isOpen, isSuperAdmin]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      toast.error("Please enter both a title and message content.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        message: message.trim(),
        priority: priority,
      };

      if (isSuperAdmin && selectedBuildingId) {
        payload.building_id = Number(selectedBuildingId);
      }

      await societyService.createAnnouncement(payload);
      toast.success("📢 Announcement published successfully!");
      setTitle("");
      setMessage("");
      setPriority("general");
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Failed to create announcement", err);
      const errDetail = err?.response?.data?.detail || err?.response?.data?.message || "Failed to publish announcement.";
      toast.error(errDetail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md p-6 space-y-4 relative animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 font-bold text-base">
              📢
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Broadcast Announcement</h3>
              <p className="text-xs text-slate-500">Publish notice to building members</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Announcement Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Water Supply Maintenance Schedule"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority / Category</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-sky-500 font-medium"
              >
                <option value="general">📢 General Notice</option>
                <option value="urgent">🚨 Urgent / Emergency</option>
                <option value="maintenance">🛠️ Maintenance</option>
                <option value="event">🎉 Society Event</option>
              </select>
            </div>

            {isSuperAdmin && buildings.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Building</label>
                <select
                  value={selectedBuildingId}
                  onChange={(e) => setSelectedBuildingId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-sky-500 font-medium"
                >
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Announcement Details / Message *</label>
            <textarea
              rows="4"
              required
              placeholder="Enter full details of the notice or announcement..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
            >
              {submitting ? "Publishing..." : "Publish Announcement"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateAnnouncementModal;
