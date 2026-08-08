import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import apiClient from "../../services/api";
import societyService from "../../services/societyService";
import useToast from "../../hooks/useToast";

const CreateComplaintModal = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [recipients, setRecipients] = useState([]);
  const [selectedRecipient, setSelectedRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [loadingRecipients, setLoadingRecipients] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const fetchRecipients = async () => {
      setLoadingRecipients(true);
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
          if (r && r.id && !recipientMap.has(r.id)) {
            recipientMap.set(r.id, r);
          }
        });

        // Filter out logged in user (self) from target recipient options
        const list = Array.from(recipientMap.values()).filter((r) => r.id !== user?.id);
        setRecipients(list);
        if (list.length > 0) {
          setSelectedRecipient(list[0].id);
        }
      } catch (err) {
        console.error("Failed to load recipients", err);
      } finally {
        setLoadingRecipients(false);
      }
    };

    fetchRecipients();
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRecipient || !subject.trim() || !description.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      await societyService.createComplaint({
        recipient: Number(selectedRecipient),
        subject: subject.trim(),
        description: description.trim(),
      });

      toast.success("⚠️ Complaint ticket submitted successfully!");
      setSubject("");
      setDescription("");
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Failed to create complaint ticket", err);
      const errMsg = err?.response?.data?.detail || err?.response?.data?.recipient?.[0] || "Failed to submit complaint.";
      toast.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md p-6 space-y-4 relative animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 font-bold text-base">
              ⚠️
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">File a Complaint Ticket</h3>
              <p className="text-xs text-slate-500">Route issue directly to society management</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Recipient Admin *</label>
            {loadingRecipients ? (
              <p className="text-xs text-slate-400 py-2">Loading available admins...</p>
            ) : recipients.length === 0 ? (
              <p className="text-xs text-rose-500 py-1">No building or super admins available.</p>
            ) : (
              <select
                value={selectedRecipient}
                onChange={(e) => setSelectedRecipient(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-amber-500 font-medium"
              >
                {recipients.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.flat ? "🏢 Building Admin" : "👑 Super Admin (Global Escalate)"} — {r.first_name ? `${r.first_name} ${r.last_name || ""}` : r.username}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Complaint Subject *</label>
            <input
              type="text"
              required
              placeholder="e.g. Water leakage in block elevator"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Detailed Description *</label>
            <textarea
              rows="4"
              required
              placeholder="Explain the problem clearly so admin can investigate and resolve it..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500 resize-none"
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
              disabled={submitting || loadingRecipients}
              className="px-5 py-2 text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 active:bg-amber-700 rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-50"
            >
              {submitting ? "Submitting Ticket..." : "Submit Complaint Ticket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateComplaintModal;
