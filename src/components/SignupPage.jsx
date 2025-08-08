import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from "../api";

const SignupPage = ({ onSignupSuccess }) => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("resident");
  const [inviteCode, setInviteCode] = useState("");

  const [buildings, setBuildings] = useState([]);
  const [flats, setFlats] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState("");
  const [selectedFlat, setSelectedFlat] = useState("");

  const isAdmin = role === "admin";
  const isResident = role === "resident";

  useEffect(() => {
    axios.get(`${API_BASE_URL}/api/building/`)
      .then((res) => setBuildings(res.data))
      .catch((err) => console.error("Failed to load buildings", err));
  }, []);

  useEffect(() => {
    if (!selectedBuilding) {
      setFlats([]);
      setSelectedFlat("");
      return;
    }

    axios.get(`${API_BASE_URL}/api/flat/?building_id=${selectedBuilding}`)
      .then((res) => setFlats(res.data))
      .catch((err) => console.error("Failed to load flats", err));
  }, [selectedBuilding]);

  const handleSignup = async (e) => {
    e.preventDefault();

    if (password !== password2) {
      alert("❌ Passwords do not match");
      return;
    }

    const payload = {
      username,
      email,
      password,
      password2,
      first_name: firstName,
      last_name: lastName,
      phone,
      role,
    };

    // Add invite code for admins
    if (isAdmin) {
      payload.invite_code = inviteCode;
    }

    // Add building and flat for resident or building admin
    if (isResident || (isAdmin && inviteCode === "BUILDINGADMIN123")) {
      payload.building_id = selectedBuilding || null;
      payload.flat_id = selectedFlat || null;
    }

    try {
      await axios.post(`${API_BASE_URL}/api/signup/`, payload);
      alert("✅ Signup successful! Redirecting...");
      onSignupSuccess && onSignupSuccess();
    } catch (err) {
      console.error(err);
      const errorMsg =
        err.response?.data?.invite_code?.[0] ||
        err.response?.data?.username?.[0] ||
        err.response?.data?.email?.[0] ||
        err.response?.data?.password?.[0] ||
        err.response?.data?.detail ||
        "Signup failed";
      alert("❌ " + errorMsg);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white shadow-md rounded-lg">
      <h2 className="text-2xl font-bold mb-4 text-center">📝 Signup</h2>
      <form onSubmit={handleSignup}>
        <label className="block mb-2 font-medium">Username</label>
        <input className="w-full border px-3 py-2 rounded mb-4" required value={username} onChange={e => setUsername(e.target.value)} />

        <label className="block mb-2 font-medium">Email</label>
        <input type="email" className="w-full border px-3 py-2 rounded mb-4" required value={email} onChange={e => setEmail(e.target.value)} />

        <label className="block mb-2 font-medium">Password</label>
        <input type="password" className="w-full border px-3 py-2 rounded mb-4" required value={password} onChange={e => setPassword(e.target.value)} />

        <label className="block mb-2 font-medium">Confirm Password</label>
        <input type="password" className="w-full border px-3 py-2 rounded mb-4" required value={password2} onChange={e => setPassword2(e.target.value)} />

        <label className="block mb-2 font-medium">First Name</label>
        <input className="w-full border px-3 py-2 rounded mb-4" value={firstName} onChange={e => setFirstName(e.target.value)} />

        <label className="block mb-2 font-medium">Last Name</label>
        <input className="w-full border px-3 py-2 rounded mb-4" value={lastName} onChange={e => setLastName(e.target.value)} />

        <label className="block mb-2 font-medium">Phone</label>
        <input className="w-full border px-3 py-2 rounded mb-4" value={phone} onChange={e => setPhone(e.target.value)} />

        <label className="block mb-2 font-medium">Role</label>
        <select className="w-full border px-3 py-2 rounded mb-4" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="resident">Resident</option>
          <option value="admin">Admin</option>
        </select>

        {isAdmin && (
          <>
            <label className="block mb-2 font-medium">Invite Code (required for Admin)</label>
            <input className="w-full border px-3 py-2 rounded mb-4" value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
          </>
        )}

        {(isResident || (isAdmin && inviteCode === "BUILDINGADMIN123")) && (
          <>
            <label className="block mb-2 font-medium">Building</label>
            <select className="w-full border px-3 py-2 rounded mb-4" value={selectedBuilding} onChange={e => setSelectedBuilding(e.target.value)} required>
              <option value="">-- Select Building --</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>

            <label className="block mb-2 font-medium">Flat</label>
            <select className="w-full border px-3 py-2 rounded mb-4" value={selectedFlat} onChange={e => setSelectedFlat(e.target.value)} required disabled={!selectedBuilding}>
              <option value="">-- Select Flat --</option>
              {flats.map((f) => (
                <option key={f.id} value={f.id}>{f.number}</option>
              ))}
            </select>
          </>
        )}

        <button type="submit" className="w-full bg-purple-600 text-white py-2 rounded hover:bg-purple-700">
          Signup
        </button>
      </form>
    </div>
  );
};

export default SignupPage;
