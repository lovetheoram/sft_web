import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import societyService from "../services/societyService";
import LoadingSpinner from "./common/LoadingSpinner";

const UserHomePage = ({ onNavigate }) => {
  const { user, isSuperAdmin, isBuildingAdmin } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // Fetch announcements for the carousel
  useEffect(() => {
    let isMounted = true;
    const fetchAnnouncements = async () => {
      try {
        const data = await societyService.getAnnouncements({ limit: 10 });
        const list = Array.isArray(data) ? data : (data.results || []);
        if (isMounted) {
          setAnnouncements(list);
        }
      } catch (err) {
        console.warn("Failed to fetch announcements for home carousel", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchAnnouncements();
    return () => { isMounted = false; };
  }, []);

  // Auto-sliding Carousel timer (4 seconds interval, pauses on hover)
  useEffect(() => {
    if (announcements.length <= 1 || isHovered) return;

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % announcements.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [announcements.length, isHovered]);

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + announcements.length) % announcements.length);
  };

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % announcements.length);
  };

  const displayName = user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username || 'Member';
  const buildingName = user?.flat?.building?.name || (isSuperAdmin ? 'Global Society' : 'Resident Portal');
  const flatNumber = user?.flat?.number ? `Flat ${user.flat.number}` : (isSuperAdmin ? 'Super Admin' : isBuildingAdmin ? 'Building Admin' : '');

  const getPriorityBadge = (priority) => {
    const p = (priority || '').toLowerCase();
    if (p === 'urgent' || p === 'emergency') {
      return <span className="bg-rose-500 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider animate-pulse">🚨 Urgent</span>;
    }
    if (p === 'maintenance') {
      return <span className="bg-amber-500 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">🛠️ Maintenance</span>;
    }
    return <span className="bg-sky-500 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">📢 General</span>;
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* ── Personalized Welcome Hero Banner ── */}
      <div className="bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        {/* Subtle decorative background blur shapes */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-sky-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-sm">
              🏛️ {buildingName} {flatNumber && `• ${flatNumber}`}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-blue-300">{displayName}</span> 👋
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Your centralized society management hub. Track maintenance income, verify cash payments, file complaints, and stay informed with official announcements.
          </p>
        </div>
      </div>

      {/* ── AUTO-SLIDING ANNOUNCEMENTS CAROUSEL ── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              📢 Society Announcements & Notice Board
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Official broadcasts and urgent updates from society management
            </p>
          </div>

          <button
            onClick={() => onNavigate?.('community')}
            className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1"
          >
            View All →
          </button>
        </div>

        {loading ? (
          <div className="py-8 flex justify-center">
            <LoadingSpinner size="md" label="Loading announcements..." />
          </div>
        ) : announcements.length === 0 ? (
          <div className="py-8 text-center bg-slate-50 border border-slate-100 rounded-xl space-y-1">
            <div className="text-2xl">📢</div>
            <p className="text-xs font-semibold text-slate-600">No active announcements</p>
            <p className="text-[11px] text-slate-400">All quiet! Official notices will appear here automatically.</p>
          </div>
        ) : (
          <div
            className="relative bg-gradient-to-r from-sky-50/70 via-slate-50 to-blue-50/70 border border-sky-100 rounded-xl p-5 sm:p-6 transition-all duration-300 min-h-[160px] flex flex-col justify-between"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {/* Current Slide Content */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {getPriorityBadge(announcements[currentSlide]?.priority || announcements[currentSlide]?.category)}
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                    !announcements[currentSlide]?.building
                      ? "bg-purple-50 text-purple-700 border-purple-200"
                      : "bg-blue-50 text-blue-700 border-blue-200"
                  }`}>
                    {!announcements[currentSlide]?.building ? "👑 Super Admin (Global Notice)" : `🏢 Building Admin (${announcements[currentSlide].building?.name || 'Local Block'})`}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {announcements[currentSlide]?.created_at ? new Date(announcements[currentSlide].created_at).toLocaleDateString() : ''}
                  </span>
                </div>

                <span className="text-[10px] font-mono text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                  Notice {currentSlide + 1} of {announcements.length}
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                {announcements[currentSlide]?.title || 'Notice Title'}
              </h3>

              <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                {announcements[currentSlide]?.message || announcements[currentSlide]?.content || 'No details provided.'}
              </p>
            </div>

            {/* Navigation Arrows & Indicator Dots */}
            <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-200/60">
              <div className="flex items-center gap-1.5">
                {announcements.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      currentSlide === idx ? "w-6 bg-sky-600" : "w-2 bg-slate-300 hover:bg-slate-400"
                    }`}
                    title={`Go to notice ${idx + 1}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handlePrevSlide}
                  className="w-8 h-8 rounded-lg bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 flex items-center justify-center font-bold text-xs transition shadow-sm"
                  title="Previous Notice"
                >
                  ←
                </button>
                <button
                  onClick={handleNextSlide}
                  className="w-8 h-8 rounded-lg bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 flex items-center justify-center font-bold text-xs transition shadow-sm"
                  title="Next Notice"
                >
                  →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── PLATFORM FEATURES & OVERVIEW ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Maintenance & Income Audit */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2.5 card-hover-effect hover:border-sky-300">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 font-bold text-lg">
            💳
          </div>
          <h3 className="text-sm font-bold text-slate-900">Income & Cash Auditing</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Record maintenance payments online with payment proof, or pay cash directly to building admin with instant verification.
          </p>
          <button
            onClick={() => onNavigate?.('payments')}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 pt-1 flex items-center gap-1 group active:scale-95"
          >
            <span>Go to Income Ledger</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </button>
        </div>

        {/* Card 2: Financial Summary */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2.5 card-hover-effect hover:border-sky-300">
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 font-bold text-lg">
            📊
          </div>
          <h3 className="text-sm font-bold text-slate-900">Financial Reports</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Complete transparency into monthly opening balances, member collections, category expenses, and closing balances.
          </p>
          <button
            onClick={() => onNavigate?.('dashboard')}
            className="text-xs font-bold text-sky-700 hover:text-sky-800 pt-1 flex items-center gap-1 group active:scale-95"
          >
            <span>View Balance Sheet</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </button>
        </div>

        {/* Card 3: Complaints & Redressal */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2.5 card-hover-effect hover:border-sky-300">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 font-bold text-lg">
            ⚠️
          </div>
          <h3 className="text-sm font-bold text-slate-900">Complaint Redressal</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Direct ticket logging for plumbing, electrical, maintenance, or security issues directly to your building admin.
          </p>
          <button
            onClick={() => onNavigate?.('community')}
            className="text-xs font-bold text-amber-700 hover:text-amber-800 pt-1 flex items-center gap-1 group active:scale-95"
          >
            <span>File a Complaint</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserHomePage;
