import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Server, Database, Activity, RefreshCw, CheckCircle2 } from 'lucide-react';

/**
 * ServerWarmupModal component.
 * Continuous server & DB health lookup component mounted globally in App.jsx.
 * Works seamlessly across all routes whether the user is logged in or logged out.
 * 
 * - Silently polls /api/health/ every 20 seconds when online.
 * - If connection fails or backend sleeps, opens full progress overlay and polls every 2.5s.
 * - Automatically dismisses once backend & DB respond with 200 OK.
 */
const ServerWarmupModal = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(5);
  const [statusMessage, setStatusMessage] = useState('Initializing server connection...');
  const [isWarmedUp, setIsWarmedUp] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let progressTimer = null;
    let pollTimer = null;

    const startProgressAnimation = () => {
      if (progressTimer) clearInterval(progressTimer);
      progressTimer = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 95) return 95;
          const increment = Math.random() * 2 + 1;
          const next = prev + increment;
          
          if (next > 75) {
            setStatusMessage('Almost ready! Finalizing database handshake...');
          } else if (next > 45) {
            setStatusMessage('Warming up database connection pool...');
          } else if (next > 20) {
            setStatusMessage('Booting server container...');
          }
          return next;
        });
      }, 1000);
    };

    const checkHealth = async () => {
      try {
        const response = await api.get('/health/', { timeout: 4000 });
        if (response.status === 200 && isMounted) {
          setIsWarmedUp(true);
          setProgress(100);
          setStatusMessage('Server online & ready!');
          if (progressTimer) clearInterval(progressTimer);
          
          // Auto-dismiss modal overlay after short success indicator
          setTimeout(() => {
            if (isMounted) setIsVisible(false);
          }, 800);
        }
      } catch (err) {
        if (isMounted) {
          // Connection lost or warming up -> show modal overlay & start progress animation
          setIsVisible(true);
          setIsWarmedUp(false);
          setFailed(false);
          startProgressAnimation();
        }
      }
    };

    // Initial load check
    startProgressAnimation();
    checkHealth();

    // Health check polling loop: fast (2.5s) when modal is open/reconnecting, normal (14 mins) when online
    pollTimer = setInterval(checkHealth, isVisible ? 2500 : 14 * 60 * 1000);

    // Timeout alert if sleeping takes longer than 65s
    const maxTimer = setTimeout(() => {
      if (isMounted && !isWarmedUp && isVisible) {
        setFailed(true);
        setStatusMessage('Server is taking longer than expected. Click reload.');
      }
    }, 65000);

    return () => {
      isMounted = false;
      if (progressTimer) clearInterval(progressTimer);
      if (pollTimer) clearInterval(pollTimer);
      clearTimeout(maxTimer);
    };
  }, [isVisible, isWarmedUp]);

  if (!isVisible) return null;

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
          Server & Database lookup active across all routes. Initial boot & reconnection status.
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
            className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white font-medium text-sm rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Reload & Retry
          </button>
        )}
      </div>
    </div>
  );
};

export default ServerWarmupModal;
