import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../api";
import axios from "axios";

const HomePage = ({ onLoginSuccess, onSignupSuccess }) => {
  const { login } = useAuth();
  const [authTab, setAuthTab] = useState("login"); // "login" | "signup"

  // Login state
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Signup state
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
  const [signupError, setSignupError] = useState("");
  const [signupLoading, setSignupLoading] = useState(false);

  const isAdmin = role === "admin";
  const isResident = role === "resident";

  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/api/building/`)
      .then((res) => setBuildings(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedBuilding) {
      setFlats([]);
      setSelectedFlat("");
      return;
    }
    axios
      .get(`${API_BASE_URL}/api/flat/?building_id=${selectedBuilding}`)
      .then((res) => setFlats(res.data))
      .catch(() => {});
  }, [selectedBuilding]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginUsername.trim() || !loginPassword.trim()) {
      setLoginError("Please enter both username and password.");
      return;
    }
    setLoginError("");
    setLoginLoading(true);
    try {
      await login({ username: loginUsername, password: loginPassword });
      onLoginSuccess?.();
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        "Invalid username or password.";
      setLoginError(msg);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (password !== password2) {
      setSignupError("Passwords do not match.");
      return;
    }
    setSignupError("");
    setSignupLoading(true);

    const payload = {
      username, email, password, password2,
      first_name: firstName, last_name: lastName, phone, role,
    };
    if (isAdmin) payload.invite_code = inviteCode;
    if (isResident || (isAdmin && inviteCode === "BUILDINGADMIN123")) {
      payload.building_id = selectedBuilding || null;
      payload.flat_id = selectedFlat || null;
    }

    try {
      await axios.post(`${API_BASE_URL}/api/signup/`, payload);
      onSignupSuccess?.();
      setAuthTab("login");
      setUsername(""); setEmail(""); setPassword(""); setPassword2("");
      setFirstName(""); setLastName(""); setPhone("");
    } catch (err) {
      const msg =
        err.response?.data?.invite_code?.[0] ||
        err.response?.data?.username?.[0] ||
        err.response?.data?.email?.[0] ||
        err.response?.data?.password?.[0] ||
        err.response?.data?.detail ||
        "Signup failed. Please check your inputs.";
      setSignupError(msg);
    } finally {
      setSignupLoading(false);
    }
  };

  const inputCls =
    "w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition";

  return (
    <div className="min-h-[calc(100vh-56px)] flex flex-col">

      {/* ─── Hero Section ──────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-20 px-4 py-10 lg:py-0">

        {/* Left: Hero Content */}
        <div className="max-w-lg text-center lg:text-left space-y-6">
          <div className="inline-flex items-center gap-2 bg-sky-50 text-sky-700 text-xs font-bold px-3 py-1.5 rounded-full border border-sky-200">
            <span className="w-2 h-2 bg-sky-500 rounded-full animate-pulse" />
            Enterprise Financial Management
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Society Finance
            <span className="block text-sky-600">Tracker</span>
          </h1>

          <p className="text-slate-600 text-base leading-relaxed max-w-md">
            A complete financial management platform for residential societies. 
            Track income, manage expenses, audit payments, and visualize your 
            society's cash flow — all in one place.
          </p>

          <div className="flex flex-wrap gap-4 justify-center lg:justify-start text-xs text-slate-500 font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 bg-emerald-50 text-emerald-600 rounded flex items-center justify-center text-xs">✓</span>
              Real-time Dashboards
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 bg-emerald-50 text-emerald-600 rounded flex items-center justify-center text-xs">✓</span>
              Excel Export
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 bg-emerald-50 text-emerald-600 rounded flex items-center justify-center text-xs">✓</span>
              AI Assistant
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 bg-emerald-50 text-emerald-600 rounded flex items-center justify-center text-xs">✓</span>
              Role-Based Access
            </div>
          </div>
        </div>

        {/* Right: Auth Card */}
        <div className="w-full max-w-md">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden">

            {/* Auth Tab Selector */}
            <div className="flex border-b border-slate-200">
              <button
                onClick={() => { setAuthTab("login"); setSignupError(""); }}
                className={`flex-1 py-3 text-sm font-semibold transition ${
                  authTab === "login"
                    ? "text-sky-700 border-b-2 border-sky-600 bg-sky-50/50"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => { setAuthTab("signup"); setLoginError(""); }}
                className={`flex-1 py-3 text-sm font-semibold transition ${
                  authTab === "signup"
                    ? "text-sky-700 border-b-2 border-sky-600 bg-sky-50/50"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="p-6">

              {/* ─── Login Form ───────────────────────────── */}
              {authTab === "login" && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="text-center mb-2">
                    <h2 className="text-xl font-bold text-slate-900">Welcome back</h2>
                    <p className="text-xs text-slate-500 mt-1">Sign in to your society account</p>
                  </div>

                  {loginError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-lg px-3 py-2 text-center">
                      {loginError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Username</label>
                    <input
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      className={inputCls}
                      placeholder="your_username"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      disabled={loginLoading}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      className={inputCls}
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      disabled={loginLoading}
                    />
                  </div>

                  <button
                    id="login-submit"
                    type="submit"
                    disabled={loginLoading}
                    className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-sm py-2.5 rounded-lg shadow-sm transition"
                  >
                    {loginLoading ? "Signing in..." : "Sign In"}
                  </button>
                </form>
              )}

              {/* ─── Signup Form ──────────────────────────── */}
              {authTab === "signup" && (
                <form onSubmit={handleSignup} className="space-y-3">
                  <div className="text-center mb-1">
                    <h2 className="text-xl font-bold text-slate-900">Create account</h2>
                    <p className="text-xs text-slate-500 mt-1">Register as a society member</p>
                  </div>

                  {signupError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-lg px-3 py-2 text-center">
                      {signupError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">First Name</label>
                      <input className={inputCls} value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="John" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Last Name</label>
                      <input className={inputCls} value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Doe" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Username *</label>
                    <input className={inputCls} required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="johndoe" />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                    <input type="email" className={inputCls} required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@example.com" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Password *</label>
                      <input type="password" className={inputCls} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Confirm *</label>
                      <input type="password" className={inputCls} required value={password2} onChange={(e) => setPassword2(e.target.value)} placeholder="••••••••" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                    <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
                    <select className={inputCls} value={role} onChange={(e) => setRole(e.target.value)}>
                      <option value="resident">Resident</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  {isAdmin && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Invite Code *</label>
                      <input className={inputCls} required value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} placeholder="Enter admin invite code" />
                    </div>
                  )}

                  {(isResident || (isAdmin && inviteCode === "BUILDINGADMIN123")) && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Building *</label>
                        <select className={inputCls} required value={selectedBuilding} onChange={(e) => setSelectedBuilding(e.target.value)}>
                          <option value="">Select...</option>
                          {buildings.map((b) => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Flat *</label>
                        <select className={inputCls} required disabled={!selectedBuilding} value={selectedFlat} onChange={(e) => setSelectedFlat(e.target.value)}>
                          <option value="">Select...</option>
                          {flats.map((f) => (
                            <option key={f.id} value={f.id}>{f.number}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={signupLoading}
                    className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-sm py-2.5 rounded-lg shadow-sm transition"
                  >
                    {signupLoading ? "Creating account..." : "Create Account"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
