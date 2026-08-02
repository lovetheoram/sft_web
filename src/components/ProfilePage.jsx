import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import apiClient from "../services/api";
import useToast from "../hooks/useToast";
import LoadingSpinner from "./common/LoadingSpinner";

const ProfilePage = () => {
  const { refreshProfile } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiClient.get("/members/profile/");
      setProfile(res.data);
      setForm(res.data);
    } catch (err) {
      console.error("Failed to load profile", err);
      setError("Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (["first_name", "last_name", "phone"].includes(name)) {
      setForm((prev) => ({ ...prev, user: { ...prev.user, [name]: value } }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handlePatchUpdate = async () => {
    setSaving(true);
    setError("");
    const payload = {
      move_in_date: form.move_in_date,
      user: {
        first_name: form.user?.first_name || "",
        last_name: form.user?.last_name || "",
        phone: form.user?.phone || "",
      },
    };
    try {
      const res = await apiClient.patch("/members/profile/", payload);
      setProfile(res.data);
      setForm(res.data);
      setEditMode(false);
      await refreshProfile();
      toast.success("Profile updated successfully!");
    } catch (err) {
      console.error("Profile update failed", err);
      const msg = err?.response?.data?.detail || "Failed to update profile.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <LoadingSpinner size="lg" label="Loading profile..." />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-600 p-6 rounded-xl text-center max-w-lg mx-auto text-sm">
        {error}
      </div>
    );
  }

  const { user } = form;
  const flatInfo = user?.flat
    ? `${user.flat.building?.name || "Building"} — Unit ${user.flat.number}`
    : "No Flat Assigned";

  const inputCls = "w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition";
  const readonlyCls = "w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-600 font-medium";

  return (
    <div className="max-w-2xl mx-auto space-y-6">

      {/* Profile Header Card */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {/* Sky blue top banner */}
        <div className="h-20 bg-gradient-to-r from-sky-500 to-sky-600 relative">
          <div className="absolute -bottom-8 left-6">
            <div className="w-16 h-16 rounded-xl bg-white border-4 border-white shadow-lg flex items-center justify-center text-sky-600 font-extrabold text-2xl">
              {(user?.first_name?.[0] || user?.username?.[0] || "?").toUpperCase()}
            </div>
          </div>
        </div>

        <div className="pt-12 px-6 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {user?.first_name ? `${user.first_name} ${user.last_name || ""}` : user?.username}
              </h2>
              <p className="text-xs text-slate-500 font-mono mt-0.5">@{user?.username}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 capitalize">
                  {user?.role || "Resident"}
                </span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  🏢 {flatInfo}
                </span>
              </div>
            </div>

            {!editMode ? (
              <button
                onClick={() => setEditMode(true)}
                className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition"
              >
                ✏️ Edit Profile
              </button>
            ) : (
              <button
                onClick={() => { setEditMode(false); setForm(profile); }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs px-4 py-2 rounded-lg border border-slate-300 transition"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Profile Details Form */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          Personal Information
        </h3>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs p-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Username</label>
            <div className={readonlyCls}>{user?.username || "—"}</div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
            <div className={readonlyCls}>{user?.email || "—"}</div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">First Name</label>
            {editMode ? (
              <input name="first_name" className={inputCls} value={user?.first_name || ""} onChange={handleChange} />
            ) : (
              <div className={readonlyCls}>{user?.first_name || "—"}</div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Last Name</label>
            {editMode ? (
              <input name="last_name" className={inputCls} value={user?.last_name || ""} onChange={handleChange} />
            ) : (
              <div className={readonlyCls}>{user?.last_name || "—"}</div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
            {editMode ? (
              <input name="phone" className={inputCls} value={user?.phone || ""} onChange={handleChange} />
            ) : (
              <div className={readonlyCls}>{user?.phone || "—"}</div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Move-in Date</label>
            {editMode ? (
              <input type="date" name="move_in_date" className={inputCls} value={form.move_in_date || ""} onChange={handleChange} />
            ) : (
              <div className={readonlyCls}>{form.move_in_date || "—"}</div>
            )}
          </div>
        </div>

        {editMode && (
          <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
            <button
              onClick={handlePatchUpdate}
              disabled={saving}
              className="bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-semibold text-xs px-6 py-2.5 rounded-lg shadow-sm transition"
            >
              {saving ? "Saving..." : "💾 Save Changes"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
