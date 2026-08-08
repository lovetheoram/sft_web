import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from './context/AuthContext';
import societyService from './services/societyService';
import financeService from './services/financeService';

// Page Components
import HomePage from './components/HomePage';
import UserHomePage from './components/UserHomePage';
import ProfilePage from './components/ProfilePage';
import IncomePage from './components/IncomePage';
import ExpensePage from './components/ExpensePage';
import CommunityHubPage from './components/user_utils/CommunityHubPage';
import NotificationPage from './components/admin_panel/NotificationPage';
import AdminPanel from './components/admin_panel/AdminPanel';
import FinancialSummary from './components/FinancialSummary';
import AdminDashboard from './components/admin/AdminDashboard';

// Common Components
import FloatingChatWidget from './components/common/FloatingChatWidget';
import ServerWarmupModal from './components/common/ServerWarmupModal';
import { ToastContainer } from './components/common/Toast';
import useToast from './hooks/useToast';
import useLogger from './hooks/useLogger';

const App = () => {
  const logger = useLogger('App');
  const { isAuthenticated, isSuperAdmin, isBuildingAdmin, user, logout } = useAuth();
  const { toasts, dismissToast, toast } = useToast();
  const [activeTab, setActiveTab] = useState('user-home');
  const [communitySubTab, setCommunitySubTab] = useState('notifications');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const userMenuRef = useRef(null);

  // Close user dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch unread notifications count (once on login/mount — no background polling)
  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchUnread = async () => {
      try {
        const notifs = await societyService.getNotifications({ seen: false });
        if (Array.isArray(notifs)) setUnreadCount(notifs.filter(n => !n.seen).length);
      } catch {
        // Silent
      }
    };
    fetchUnread();
  }, [isAuthenticated]);

  // Log auth state
  useEffect(() => {
    if (isAuthenticated) {
      logger.info('User authenticated', { role: user?.role, username: user?.username });
    }
  }, [isAuthenticated, user, logger]);

  // Listen for forced logout events
  useEffect(() => {
    const handleForcedLogout = () => {
      toast.warning('Session expired. Please sign in again.');
      setActiveTab('home');
    };
    window.addEventListener('auth_logout', handleForcedLogout);
    return () => window.removeEventListener('auth_logout', handleForcedLogout);
  }, [toast]);

  const handleLoginSuccess = () => {
    logger.info('Login success');
    toast.success('Welcome back!');
    setActiveTab('user-home');
  };

  const handleSignupSuccess = () => {
    logger.info('Signup success');
    toast.success('Account created! Please sign in.');
  };

  const handleLogout = () => {
    logout();
    toast.info('Signed out successfully.');
    setActiveTab('home');
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    logger.info('User logged out');
  };

  // Redirect unauthenticated users to home; redirect authenticated users to user-home if on landing
  useEffect(() => {
    if (isAuthenticated && activeTab === 'home') {
      setActiveTab('user-home');
    }
    if (!isAuthenticated && activeTab !== 'home') {
      setActiveTab('home');
    }
  }, [isAuthenticated, activeTab]);

  // ─── Define tabs strictly by role ──────────────────────────────
  const buildTabs = () => {
    if (!isAuthenticated) return [];

    // Super Admin navigation
    if (isSuperAdmin) {
      return [
        { id: 'user-home', label: 'Home', icon: '🏠' },
        { id: 'admin-dashboard', label: 'Admin Dashboard', icon: '⚙️' },
      ];
    }

    // Building Admin navigation
    if (isBuildingAdmin) {
      return [
        { id: 'user-home', label: 'Home', icon: '🏠' },
        { id: 'dashboard', label: 'Financial Summary', icon: '📊' },
        { id: 'income', label: 'Income & Payments', icon: '💳' },
        { id: 'expenses', label: 'Record Expenses', icon: '🧾' },
        { id: 'admin-dashboard', label: 'Admin Dashboard', icon: '⚙️' },
      ];
    }

    // Resident navigation
    return [
      { id: 'user-home', label: 'Home', icon: '🏠' },
      { id: 'dashboard', label: 'Financial Summary', icon: '📊' },
      { id: 'payments', label: 'My Payments', icon: '💳' },
    ];
  };

  const tabs = buildTabs();

  // Render active page content
  const renderContent = () => {
    if (!isAuthenticated) {
      return <HomePage onLoginSuccess={handleLoginSuccess} onSignupSuccess={handleSignupSuccess} />;
    }

    switch (activeTab) {
      case 'user-home':
        return <UserHomePage onNavigate={(target) => {
          if (target === 'community') {
            setActiveTab('notifications');
          } else {
            setActiveTab(target);
          }
        }} />;
      case 'dashboard':
        return <FinancialSummary />;
      case 'payments':
      case 'income':
        return <IncomePage />;
      case 'expenses':
        return <ExpensePage />;
      case 'community':
      case 'notifications':
        return <NotificationPage />;
      case 'admin-dashboard':
      case 'admin-control':
      case 'admin-analytics':
        return <AdminDashboard />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <UserHomePage onNavigate={setActiveTab} />;
    }
  };

  const navClick = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  };

  // Bell Icon click -> opens Notifications directly as standalone page
  const handleBellClick = () => {
    setActiveTab('notifications');
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  };

  const initials = (user?.first_name?.[0] || user?.username?.[0] || '?').toUpperCase();
  const displayName = user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username || '';
  const buildingName = user?.flat?.building?.name || (isSuperAdmin ? 'Global Scope' : 'Resident');
  const roleBadge = isSuperAdmin ? 'Super Admin' : isBuildingAdmin ? 'Building Admin' : 'Resident';

  return (
    <div className="w-screen h-screen flex flex-col bg-slate-50 font-sans text-slate-800 overflow-hidden">

      {/* ─── Top Header / Navigation Bar ─────────────────────────────── */}
      <header className="bg-white border-b border-slate-200 shadow-sm z-30 flex-shrink-0">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6">
          <div className="h-14 flex items-center justify-between">

            {/* Left: Logo + Brand */}
            <div className="flex items-center gap-3">
              {/* Mobile hamburger */}
              {isAuthenticated && (
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-2 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition text-lg"
                >
                  {mobileMenuOpen ? '✕' : '☰'}
                </button>
              )}

              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                  SF
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-bold text-slate-900 leading-tight">Society Finance</p>
                  <p className="text-[10px] text-slate-500 leading-tight">Tracker</p>
                </div>
              </div>
            </div>

            {/* Center: Navigation Tabs (Desktop) */}
            {isAuthenticated && (
              <nav className="hidden md:flex items-center gap-1 h-full">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      id={`nav-${tab.id}`}
                      onClick={() => navClick(tab.id)}
                      className={`
                        relative h-full px-3 lg:px-4 flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap
                        ${isActive
                          ? 'text-sky-700 font-bold'
                          : 'text-slate-500 hover:text-slate-800'
                        }
                      `}
                    >
                      <span className="text-sm">{tab.icon}</span>
                      <span>{tab.label}</span>
                      {isActive && (
                        <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-sky-600 rounded-full" />
                      )}
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Right: Bell Icon Trigger + User Avatar Popover */}
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {/* Single Header Bell Button -> Opens Community Hub (Notices / Notifications / Complaints) */}
                <button
                  id="header-notification-bell"
                  onClick={handleBellClick}
                  className={`relative p-2 rounded-xl transition border ${
                    activeTab === 'community'
                      ? 'bg-sky-50 text-sky-700 border-sky-300 font-bold'
                      : 'text-slate-600 hover:text-sky-600 hover:bg-sky-50 border-slate-200'
                  }`}
                  title="Community Notices & Notifications"
                >
                  🔔
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border border-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Avatar Menu Popover Container */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    id="user-menu-avatar-btn"
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition border border-transparent focus:border-sky-200"
                  >
                    <div className="w-8 h-8 rounded-full bg-sky-600 text-white font-bold text-xs flex items-center justify-center shadow-sm">
                      {initials}
                    </div>
                    <span className="text-xs text-slate-400">▾</span>
                  </button>

                  {/* Dropdown Popover */}
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden text-xs">
                      {/* User Info Header */}
                      <div className="p-3.5 bg-sky-50/70 border-b border-slate-100 space-y-1">
                        <p className="font-bold text-slate-900 truncate">{displayName}</p>
                        <p className="text-[11px] text-slate-500 font-mono truncate">@{user?.username}</p>
                        <div className="flex items-center justify-between pt-1">
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            isSuperAdmin
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : isBuildingAdmin
                              ? 'bg-sky-100 text-sky-800 border border-sky-200'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}>
                            {roleBadge}
                          </span>
                          <span className="text-[10px] text-slate-500 truncate max-w-[110px]">
                            {buildingName}
                          </span>
                        </div>
                      </div>

                      {/* Menu Actions */}
                      <div className="p-1 space-y-0.5">
                        <button
                          id="popover-profile-btn"
                          onClick={() => navClick('profile')}
                          className="w-full text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-sky-50 hover:text-sky-700 font-medium transition flex items-center gap-2"
                        >
                          <span>👤</span> My Profile
                        </button>
                        <button
                          id="popover-logout-btn"
                          onClick={handleLogout}
                          className="w-full text-left px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 font-medium transition flex items-center gap-2"
                        >
                          <span>🚪</span> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 font-medium">
                Society Finance Tracker
              </div>
            )}
          </div>
        </div>

      </header>

      {/* ─── Mobile Navigation Side-Drawer Overlay ─────────────────────── */}
      {isAuthenticated && mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Slide-over Drawer Panel */}
          <div className="relative z-10 w-72 max-w-[80vw] bg-white h-full shadow-2xl flex flex-col justify-between p-5">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                    SF
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 leading-tight">Society Finance</p>
                    <p className="text-[10px] text-slate-500 leading-tight">Navigation</p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-sm font-bold"
                >
                  ✕
                </button>
              </div>

              {/* User Identity Card */}
              <div className="p-3 bg-sky-50/80 border border-sky-100 rounded-xl mb-4 space-y-1">
                <p className="text-xs font-bold text-slate-900 truncate">{displayName}</p>
                <p className="text-[10px] text-slate-500 font-mono truncate">@{user?.username}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                    isSuperAdmin
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : isBuildingAdmin
                      ? 'bg-sky-100 text-sky-800 border border-sky-200'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}>
                    {roleBadge}
                  </span>
                  <span className="text-[10px] text-slate-500 truncate max-w-[100px]">
                    {buildingName}
                  </span>
                </div>
              </div>

              {/* Navigation Links */}
              <nav className="space-y-1">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => navClick(tab.id)}
                      className={`
                        w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition
                        ${isActive
                          ? 'bg-sky-600 text-white font-bold shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }
                      `}
                    >
                      <span className="text-base">{tab.icon}</span>
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-slate-100 space-y-1">
              <button
                onClick={() => navClick('profile')}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
              >
                <span>👤</span> My Profile
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
              >
                <span>🚪</span> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Main Content Area ───────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-6">
          {renderContent()}
        </div>
      </main>

      {/* ─── Floating AI Chat Widget (authenticated only) ────────── */}
      {isAuthenticated && <FloatingChatWidget />}

      {/* ─── Global Toast Notifications ──────────────────────────── */}
      <ToastContainer toasts={toasts} onClose={dismissToast} />

      {/* ─── Global Continuous Server & DB Warmup Health Lookup ─── */}
      <ServerWarmupModal />
    </div>
  );
};

export default App;
