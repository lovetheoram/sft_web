import React, { useState, useEffect } from "react";
import axios from "axios";
import HomePage from "./components/HomePage";
import LoginPage from "./components/LoginPage";
import SignupPage from "./components/SignupPage";
import ProfilePage from "./components/ProfilePage";
import IncomePage from "./components/IncomePage";
import ExpensePage from "./components/ExpensePage";
import ComplaintForm from "./components/user_utils/ComplaintForm";
import AnnouncementPageUser from "./components/user_utils/AnnouncementPageUser";
import AdminPanel from "./components/admin_panel/AdminPanel";
import { API_BASE_URL } from "./api";
import FinancialSummary from "./components/FinancialSummary"
import AdminDashboard from "./components/admin/AdminDashboard"
import AIChatPage from "./components/AIChatPage";
const App = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [role, setRole] = useState(null);
  const [flatExist, setFlatExist] = useState(false);

  const fetchUserProfile = async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    try {
      const [, payloadBase64] = token.split(".");
      const payload = JSON.parse(atob(payloadBase64));
      const currentTime = Math.floor(Date.now() / 1000);
      if (payload.exp < currentTime) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        return;
      }

      const res = await axios.get(`${API_BASE_URL}/api/currentUser/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setIsLoggedIn(true);
      setRole(res.data.role);
      if (res.data.flat != null) setFlatExist(true);
    } catch (err) {
      console.error("Failed to fetch user profile:", err);
      setIsLoggedIn(false);
      setRole(null);
    }
  };

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    fetchUserProfile();
    setActiveIndex(0);
  };

  const handleSignupSuccess = () => {
    setActiveIndex(1);
  };

  const isAdmin = role === "admin";

  const allTabs = [
    { label: "Home", component: <HomePage /> },
    { label: "Login", component: <LoginPage onLoginSuccess={handleLoginSuccess} />,condition: !isLoggedIn, },
    { label: "Signup", component: <SignupPage onSignupSuccess={handleSignupSuccess} />,condition: !isLoggedIn, },
    { label: "Profile", component: <ProfilePage />, condition: isLoggedIn && flatExist },
    { label: "Announcement", component: <AnnouncementPageUser />, condition: isLoggedIn && flatExist },
    { label: "Complaint", component: <ComplaintForm />, condition: isLoggedIn && flatExist },
    { label: "Income", component: <IncomePage />, condition: isLoggedIn && flatExist },
    { label: "Expense", component: <ExpensePage />, condition: isAdmin && flatExist },
    {
      label: "Financial Summary",
      component:<FinancialSummary/>,
      condition: isLoggedIn && flatExist,
    },
    { label: "Admin Panel", component: <AdminPanel />, condition: isAdmin },
    { label: "Admin Dashboard", component: <AdminDashboard />, condition: isAdmin },
    { label: "AI Chat", component: <AIChatPage/>,condition: isLoggedIn},
  ];

  const TABS = allTabs.filter((tab) => tab.condition === undefined || tab.condition);

// return (
//   <div className="w-screen h-screen flex flex-col bg-white overflow-hidden">
//     {/* Header */}
//     <header className="py-6 px-6 border-b border-gray-200 bg-white">
//       <h1 className="text-3xl font-extrabold text-center text-purple-700">
//         🏘️ Society Finance Tracker
//       </h1>
//     </header>

//     {/* Tabs */}
//     <nav className="border-b border-gray-100 bg-white px-4 py-3">
//       <div className="flex flex-wrap justify-center gap-3 overflow-x-auto no-scrollbar">
//         {TABS.map((tab, index) => (
//           <button
//             key={tab.label}
//             onClick={() => setActiveIndex(index)}
//             className={`px-5 py-2 rounded-full border text-sm transition-all whitespace-nowrap ${
//               index === activeIndex
//                 ? "bg-purple-600 text-white border-purple-600 font-semibold"
//                 : "bg-gray-100 text-gray-800 border-gray-300"
//             }`}
//           >
//             {tab.label}
//           </button>
//         ))}
//       </div>
//     </nav>

//     {/* Main Content */}
//     <main className="flex-1 overflow-y-auto bg-gray-50 p-6">
//       <div className="w-full max-w-6xl mx-auto bg-white border border-gray-200 rounded-xl shadow-sm p-6 min-h-[500px]">
//         {TABS[activeIndex]?.component}
//       </div>
//     </main>
//   </div>
// );


return (
  <div className="w-screen h-screen flex flex-col bg-gradient-to-br from-sky-100 via-sky-200 to-white overflow-hidden">
    {/* Header */}

    <header className="py-5 px-6 border-b border-blue-200 bg-white shadow-md flex justify-between items-center animate-fade-in">
      <h1 className="text-3xl font-extrabold text-sky-700 tracking-tight">🏘️ Society Finance Tracker</h1>
      {isLoggedIn && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-600">Hi, User!</span>
          <div className="w-9 h-9 rounded-full bg-sky-500 flex items-center justify-center text-white shadow-md">
            <i className="fas fa-user"></i>
          </div>
        </div>
      )}
    </header>

    {/* Tabs */}
    <nav className="border-b border-blue-100 bg-white px-4 py-3 shadow-sm animate-slide-in-down">
      <div className="flex flex-wrap justify-center gap-4 overflow-x-auto no-scrollbar">
        {TABS.map((tab, index) => (
          <button
            key={tab.label}
            onClick={() => setActiveIndex(index)}
            className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 transform hover:scale-105 ${
              index === activeIndex
                ? "bg-sky-500 text-white shadow-md"
                : "bg-white text-sky-700 border border-sky-300 hover:bg-sky-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>

    {/* Main Content */}
    <main className="flex-1 overflow-y-auto bg-sky-50 p-6 animate-fade-in">
      <div className="w-full max-w-6xl mx-auto bg-white border border-blue-100 rounded-2xl shadow-xl p-8 min-h-[500px] transition duration-300 ease-in-out">
        {TABS[activeIndex]?.component}
      </div>
    </main>
  </div>
);



};

export default App;
