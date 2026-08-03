import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Server, Database, Activity, RefreshCw, CheckCircle2 } from 'lucide-react';

/**
 * ServerWarmupModal component.
 * Displays a 60-second animated warmup progress modal when Render or Neon DB is waking from sleep.
 * Continuously polls /api/health/ until backend is responsive, then automatically dismisses.
 */
const ServerWarmupModal = ({ isOpen, onClose }) => {
  const [progress, setProgress] = useState(5);
  const [statusMessage, setStatusMessage] = useState('Initializing server connection...');
  const [isWarmedUp, setIsWarmedUp] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    let progressTimer = null;
    let pollTimer = null;

    // Smoothly increment progress bar towards 95% over 60 seconds
    progressTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) return 95;
        const increment = Math.random() * 2 + 1;
        const next = prev + increment;
        
        if (next > 75) {
          setStatusMessage('Almost ready! Finalizing database handshake...');
        } else if (next > 45) {
          setStatusMessage('Warming up Neon database connection pool...');
        } else if (next > 20) {
          setStatusMessage('Booting Render web service container...');
        }
        return next;
      });
    }, 1000);

    // Health check polling loop (every 2.5 seconds)
    const checkHealth = async () => {
      try {
        const response = await api.get('/api/health/', { timeout: 4000 });
        if (response.status === 200 && isMounted) {
          setIsWarmedUp(true);
          setProgress(100);
          setStatusMessage('Server online & ready!');
          clearInterval(progressTimer);
          clearInterval(pollTimer);
          setTimeout(() => {
            if (isMounted) onClose();
          }, 800);
        }
      } catch {
        // Continue polling quietly while server is spinning up
      }
    };

    // Initial check right away
    checkHealth();
    pollTimer = setInterval(checkHealth, 2500);

    // If 65 seconds elapse without 200 OK, mark failed
    const maxTimer = setTimeout(() => {
      if (isMounted && !isWarmedUp) {
        setFailed(true);
        setStatusMessage('Server is taking longer than expected. Click reload.');
      }
    }, 65000);

    return () => {
      isMounted = false;
      clearInterval(progressTimer);
      clearInterval(pollTimer);
      clearTimeout(maxTimer);
    };
  }, [isOpen, onClose, isWarmedUp]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 transition-opacity animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full p-6 text-center overflow-hidden relative">
        
        {/* Sky Blue Header Banner */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600" />

        {/* Dynamic Icon */}
        <div className="mx-auto w-16 h-16 rounded-full bg-sky-50 flex items-center justify-center mb-4 text-sky-600 shadow-sm border border-sky-100">
          {isWarmedUp ? (
            <CheckCircle2 className="w-8 h-8 text-emerald-500 animate-bounce" />
          ) : failed ? (
            <Activity className="w-8 h-8 text-amber-500 animate-pulse" />
          ) : (
            <Server className="w-8 h-8 text-sky-600 animate-pulse" />
          )}
        </div>

        <h3 className="text-xl font-bold text-slate-800 mb-1">
          {isWarmedUp ? 'Connected & Ready!' : 'Connecting to Server & Database'}
        </h3>
        
        <p className="text-sm text-slate-500 mb-6">
          Render free tier & Neon PostgreSQL are waking up from sleep. This initial boot takes a few moments.
        </p>

        {/* Progress Bar Container */}
        <div className="w-full bg-slate-100 rounded-full h-3 mb-3 overflow-hidden p-0.5 border border-slate-200/60 shadow-inner">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isWarmedUp
                ? 'bg-emerald-500'
                : failed
                ? 'bg-amber-500'
                : 'bg-gradient-to-r from-sky-500 to-blue-600'
            }`}
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>

        {/* Status indicator & Percentage */}
        <div className="flex justify-between items-center text-xs text-slate-500 mb-4 px-1">
          <span className="flex items-center gap-1.5 font-medium text-slate-600">
            {!isWarmedUp && !failed && <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-500" />}
            {!isWarmedUp && !failed && <Database className="w-3.5 h-3.5 text-indigo-500" />}
            {statusMessage}
          </span>
          <span className="font-bold text-sky-600">{Math.round(progress)}%</span>
        </div>

        {/* Manual Retry Button if taking long */}
        {failed && (
          <button
            onClick={() => window.location.reload()}
            className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white font-medium text-sm rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Reload & Retry
          </button>
        )}
      </div>
    </div>
  );
};

export default ServerWarmupModal;
