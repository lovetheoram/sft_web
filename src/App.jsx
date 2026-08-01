import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';

// Page Components
import HomePage from './components/HomePage';
import LoginPage from './components/LoginPage';
import SignupPage from './components/SignupPage';
import ProfilePage from './components/ProfilePage';
import IncomePage from './components/IncomePage';
import ExpensePage from './components/ExpensePage';
import ComplaintForm from './components/user_utils/ComplaintForm';
import AnnouncementPageUser from './components/user_utils/AnnouncementPageUser';
import AdminPanel from './components/admin_panel/AdminPanel';
import FinancialSummary from './components/FinancialSummary';
import AdminDashboard from './components/admin/AdminDashboard';
import AIChatPage from './components/AIChatPage';

// Common Components
import { ToastContainer } from './components/common/Toast';
import useToast from './hooks/useToast';
import useLogger from './hooks/useLogger';

const App = () => {
  const logger = useLogger('App');
  const { isAuthenticated, isAdmin, hasFlatAssigned, user, logout } = useAuth();
  const { toasts, dismissToast, toast } = useToast();
  const [activeIndex, setActiveIndex] = useState(0);

  // Log auth state changes
  useEffect(() => {
    if (isAuthenticated) {
      logger.info('User authenticated', { role: user?.role, username: user?.username });
    }
  }, [isAuthenticated, user, logger]);

  // Listen for auth_logout events (dispatched by Axios interceptor on 401 failure)
  useEffect(() => {
    const handleForcedLogout = () => {
      toast.warning('Your session expired. Please sign in again.');
      setActiveIndex(0);
    };
    window.addEventListener('auth_logout', handleForcedLogout);
    return () => window.removeEventListener('auth_logout', handleForcedLogout);
  }, [toast]);

  const handleLoginSuccess = () => {
    logger.info('Login success — switching to Home tab');
    toast.success('Welcome back! You are now signed in.');
    setActiveIndex(0);
  };

  const handleSignupSuccess = () => {
    logger.info('Signup success — switching to Login tab');
    toast.success('Account created! Please sign in.');
    setActiveIndex(1);
  };

  const handleLogout = () => {
    logout();
    toast.info('You have been signed out.');
    setActiveIndex(0);
    logger.info('User logged out');
  };

  const allTabs = [
    { label: 'Home', component: <HomePage /> },
    {
      label: 'Login',
      component: <LoginPage onLoginSuccess={handleLoginSuccess} />,
      condition: !isAuthenticated,
    },
    {
      label: 'Signup',
      component: <SignupPage onSignupSuccess={handleSignupSuccess} />,
      condition: !isAuthenticated,
    },
    {
      label: 'Profile',
      component: <ProfilePage />,
      condition: isAuthenticated && hasFlatAssigned,
    },
    {
      label: 'Announcement',
      component: <AnnouncementPageUser />,
      condition: isAuthenticated && hasFlatAssigned,
    },
    {
      label: 'Complaint',
      component: <ComplaintForm />,
      condition: isAuthenticated && hasFlatAssigned,
    },
    {
      label: 'Income',
      component: <IncomePage />,
      condition: isAuthenticated && hasFlatAssigned,
    },
    {
      label: 'Expense',
      component: <ExpensePage />,
      condition: isAdmin && hasFlatAssigned,
    },
    {
      label: 'Financial Summary',
      component: <FinancialSummary />,
      condition: isAuthenticated && hasFlatAssigned,
    },
    {
      label: 'Admin Panel',
      component: <AdminPanel />,
      condition: isAdmin,
    },
    {
      label: 'Admin Dashboard',
      component: <AdminDashboard />,
      condition: isAdmin,
    },
    {
      label: 'AI Chat',
      component: <AIChatPage />,
      condition: isAuthenticated,
    },
  ];

  const TABS = allTabs.filter((tab) => tab.condition === undefined || tab.condition);

  // Guard: if activeIndex is out of bounds after tab list changes, reset to 0
  useEffect(() => {
    if (activeIndex >= TABS.length) setActiveIndex(0);
  }, [TABS.length, activeIndex]);

  return (
    <div className="w-screen h-screen flex flex-col bg-gradient-to-br from-sky-100 via-sky-200 to-white overflow-hidden">

      {/* Header */}
      <header className="py-4 px-6 border-b border-blue-200 bg-white/80 backdrop-blur-sm shadow-sm flex justify-between items-center">
        <h1 className="text-2xl font-extrabold text-sky-700 tracking-tight flex items-center gap-2">
          🏘️ <span>Society Finance Tracker</span>
        </h1>

        {isAuthenticated && (
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-semibold text-gray-700">
                {user?.first_name || user?.username}
              </span>
              <span className="text-xs text-gray-400 capitalize">{user?.role}</span>
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md text-sm">
              {(user?.first_name?.[0] || user?.username?.[0] || '?').toUpperCase()}
            </div>
            <button
              id="header-logout-btn"
              onClick={handleLogout}
              className="text-xs text-gray-500 hover:text-red-500 border border-gray-200 hover:border-red-300 px-3 py-1.5 rounded-lg transition-all"
              title="Sign out"
            >
              Sign Out
            </button>
          </div>
        )}
      </header>

      {/* Tab Navigation */}
      <nav className="border-b border-blue-100 bg-white px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap justify-center gap-2 overflow-x-auto">
          {TABS.map((tab, index) => (
            <button
              key={tab.label}
              id={`tab-${tab.label.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => setActiveIndex(index)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 transform hover:scale-105 whitespace-nowrap ${
                index === activeIndex
                  ? 'bg-sky-500 text-white shadow-md'
                  : 'bg-white text-sky-700 border border-sky-200 hover:bg-sky-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-sky-50 p-4">
        <div className="w-full max-w-6xl mx-auto bg-white border border-blue-100 rounded-2xl shadow-lg p-6 min-h-[500px] transition-all duration-300">
          {TABS[activeIndex]?.component}
        </div>
      </main>

      {/* Global Toast Notifications */}
      <ToastContainer toasts={toasts} onClose={dismissToast} />
    </div>
  );
};

export default App;
