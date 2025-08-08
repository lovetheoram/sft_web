import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../api";

const ProfilePage = () => {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("accessToken");

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  useEffect(() => {
    if (!token) {
      setError("You are not logged in.");
      return;
    }

    axios
      .get(`${API_BASE_URL}/api/members/profile/`, { headers })
      .then((res) => {
        setProfile(res.data);
        setForm(res.data);
      })
      .catch((err) => {
        console.error(err);
        setError("Failed to load profile.");
      });
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (["first_name", "last_name", "phone"].includes(name)) {
      setForm({
        ...form,
        user: {
          ...form.user,
          [name]: value,
        },
      });
    } else {
      setForm({
        ...form,
        [name]: value,
      });
    }
  };

  const handleUpdate = () => {
    const payload = {
      move_in_date: form.move_in_date,
      user: {
        first_name: form.user.first_name,
        last_name: form.user.last_name,
        phone: form.user.phone,
      },
    };

    axios
      .put(`${API_BASE_URL}/api/members/profile/`, payload, { headers })
      .then((res) => {
        setProfile(res.data);
        setForm(res.data);
        setEditMode(false);
      })
      .catch((err) => {
        console.error(err.response?.data || err);
        setError("Failed to update profile.");
      });
  };

  if (error)
    return <p className="text-red-500 text-center mt-10">{error}</p>;
  if (!profile)
    return <p className="text-center mt-10">Loading profile...</p>;

  const { user } = form;

  return (
    <div className="max-w-xl mx-auto mt-10 p-6 bg-white shadow-lg rounded-lg">
      <h2 className="text-2xl font-bold mb-4 text-center">👤 My Profile</h2>

      <div className="space-y-4">
        <InputField label="Username" value={user?.username} editable={false} />
        <InputField label="Email" value={user?.email} editable={false} />
        <InputField label="First Name" name="first_name" value={user?.first_name} editable={editMode} onChange={handleChange} />
        <InputField label="Last Name" name="last_name" value={user?.last_name} editable={editMode} onChange={handleChange} />
        <InputField label="Phone" name="phone" value={user?.phone} editable={editMode} onChange={handleChange} />
        <InputField label="Role" value={user?.role} editable={false} />
        <InputField
          label="Flat"
          value={`${user?.flat?.building?.name || ""} - ${user?.flat?.number || ""}`}
          editable={false}
        />
        <InputField
          label="Move-in Date"
          name="move_in_date"
          value={form.move_in_date}
          editable={editMode}
          onChange={handleChange}
          type="date"
        />
      </div>

      <div className="mt-6 flex justify-between">
        {editMode ? (
          <>
            <button
              onClick={handleUpdate}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              Save
            </button>
            <button
              onClick={() => setEditMode(false)}
              className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            onClick={() => setEditMode(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Edit Profile
          </button>
        )}
      </div>
    </div>
  );
};

// Reusable input field
const InputField = ({ label, name, value, editable, onChange, type = "text" }) => (
  <div>
    <label className="block text-sm font-semibold text-gray-700">{label}</label>
    {editable ? (
      <input
        type={type}
        name={name}
        value={value || ""}
        onChange={onChange}
        className="mt-1 w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring focus:ring-blue-200"
      />
    ) : (
      <p className="mt-1 p-2 bg-gray-100 rounded">{value || "-"}</p>
    )}
  </div>
);

export default ProfilePage;
