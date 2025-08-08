import React, { useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../api";

const LoginPage = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await axios.post(`${API_BASE_URL}/api/token/`, {
        username,
        password,
      });

      const { access, refresh } = response.data;
      localStorage.setItem("accessToken", access);
      localStorage.setItem("refreshToken", refresh);
      setShowSuccess(true);
    } catch (err) {
      setError("❌ Invalid username or password");
    }
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    onLoginSuccess && onLoginSuccess();
  };

//   return (
//   <div className="flex min-h-screen justify-center items-center bg-gradient-to-br from-purple-500 to-indigo-600 px-4">
//     <div className="bg-white rounded-2xl shadow-lg p-6 w-11/12 max-w-md">
//       <h2 className="text-3xl font-bold text-center text-indigo-700 mb-6">
//         🔐 Welcome Back
//       </h2>

//       {error && (
//         <p className="text-red-600 text-center mb-4">{error}</p>
//       )}

//       <div className="space-y-4">
//         <div>
//           <label className="text-sm font-medium text-gray-700 mb-1 block">
//             Username
//           </label>
//           <input
//             className="w-full border border-gray-300 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-indigo-400"
//             placeholder="your_username"
//             value={username}
//             onChange={(e) => setUsername(e.target.value)}
//           />
//         </div>

//         <div>
//           <label className="text-sm font-medium text-gray-700 mb-1 block">
//             Password
//           </label>
//           <input
//             type="password"
//             className="w-full border border-gray-300 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-indigo-400"
//             placeholder="••••••••"
//             value={password}
//             onChange={(e) => setPassword(e.target.value)}
//           />
//         </div>

//         <button
//           onClick={handleLogin}
//           className="w-full bg-indigo-600 py-2 rounded-lg text-white font-semibold hover:bg-indigo-700 transition"
//         >
//           🚀 Login
//         </button>
//       </div>

//       <p className="mt-6 text-sm text-center text-gray-500">
//         Don't have an account?{" "}
//         <span className="text-indigo-600 font-medium underline cursor-pointer">
//           Sign up
//         </span>
//       </p>
//     </div>

//     {showSuccess && (
//       <div className="fixed inset-0 flex justify-center items-center bg-black bg-opacity-50 z-50">
//         <div className="bg-white rounded-xl p-6 w-11/12 max-w-sm text-center">
//           <h3 className="text-2xl font-bold text-green-600 mb-2">
//             🎉 Login Successful!
//           </h3>
//           <p className="text-gray-700 mb-4">
//             Welcome, <span className="font-semibold">{username}</span>!
//           </p>
//           <button
//             onClick={handleSuccessClose}
//             className="bg-green-600 px-6 py-2 rounded-lg text-white font-medium hover:bg-green-700"
//           >
//             Go to Home
//           </button>
//         </div>
//       </div>
//     )}
//   </div>
// );



return (
  <div className="w-full  h-screen bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center px-4">
    <div className="bg-red rounded-2xl shadow-lg p-6 w-11/12 max-w-md">
      <h2 className="text-3xl font-bold text-center text-indigo-700 mb-6">
        🔐 Welcome Back
      </h2>

      {error && (
        <p className="text-red-600 text-center mb-4">{error}</p>
      )}

      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">
            Username
          </label>
          <input
            className="w-full border border-gray-300 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="your_username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">
            Password
          </label>
          <input
            type="password"
            className="w-full border border-gray-300 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          onClick={handleLogin}
          className="w-full bg-indigo-600 py-2 rounded-lg text-white font-semibold hover:bg-indigo-700 transition"
        >
          🚀 Login
        </button>
      </div>

      <p className="mt-6 text-sm text-center text-gray-500">
        Don't have an account?{" "}
        <span className="text-indigo-600 font-medium underline cursor-pointer">
          Sign up
        </span>
      </p>
    </div>

    {/* Success Modal */}
    {showSuccess && (
      <div className="fixed inset-0 flex justify-center items-center bg-black bg-opacity-50 z-50">
        <div className="bg-white rounded-xl p-6 w-11/12 max-w-sm text-center">
          <h3 className="text-2xl font-bold text-green-600 mb-2">
            🎉 Login Successful!
          </h3>
          <p className="text-gray-700 mb-4">
            Welcome, <span className="font-semibold">{username}</span>!
          </p>
          <button
            onClick={handleSuccessClose}
            className="bg-green-600 px-6 py-2 rounded-lg text-white font-medium hover:bg-green-700"
          >
            Go to Home
          </button>
        </div>
      </div>
    )}
  </div>
);



};

export default LoginPage;
