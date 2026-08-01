/**
 * =============================================================================
 * 🔔 TOAST — Auto-Dismiss Notification Toast Component
 * =============================================================================
 * Features:
 * - Auto-dismisses after `duration` ms (default 4000ms)
 * - Animated slide-in from bottom-right
 * - Progress bar showing time remaining
 * - Icon per toast type (success/error/warning/info)
 * - Manual close button
 * =============================================================================
 */

import React, { useEffect, useState } from 'react';

const TOAST_CONFIG = {
  success: {
    bg: 'bg-emerald-900/90 border-emerald-500/50',
    bar: 'bg-emerald-400',
    icon: '✅',
    title: 'Success',
    text: 'text-emerald-100',
  },
  error: {
    bg: 'bg-rose-900/90 border-rose-500/50',
    bar: 'bg-rose-400',
    icon: '❌',
    title: 'Error',
    text: 'text-rose-100',
  },
  warning: {
    bg: 'bg-amber-900/90 border-amber-500/50',
    bar: 'bg-amber-400',
    icon: '⚠️',
    title: 'Warning',
    text: 'text-amber-100',
  },
  info: {
    bg: 'bg-blue-900/90 border-blue-500/50',
    bar: 'bg-blue-400',
    icon: 'ℹ️',
    title: 'Info',
    text: 'text-blue-100',
  },
};

export const Toast = ({ id, message, type = 'info', duration = 4000, onClose }) => {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(100);
  const config = TOAST_CONFIG[type] ?? TOAST_CONFIG.info;

  // Slide-in animation
  useEffect(() => {
    const enterTimer = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(enterTimer);
  }, []);

  // Progress bar countdown + auto-dismiss
  useEffect(() => {
    if (!duration) return;

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
      if (remaining === 0) {
        clearInterval(interval);
        handleClose();
      }
    }, 50);

    return () => clearInterval(interval);
  }, [duration]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => onClose?.(id), 300); // wait for slide-out
  };

  return (
    <div
      className={`
        w-80 rounded-xl border backdrop-blur-md shadow-2xl overflow-hidden
        transition-all duration-300 ease-out
        ${config.bg}
        ${visible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
      `}
    >
      {/* Main content */}
      <div className="flex items-start gap-3 px-4 py-3">
        <span className="text-lg mt-0.5 flex-shrink-0">{config.icon}</span>
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-bold uppercase tracking-wider ${config.text} opacity-70`}>
            {config.title}
          </p>
          <p className={`text-sm font-medium ${config.text} mt-0.5 break-words`}>
            {message}
          </p>
        </div>
        <button
          onClick={handleClose}
          className="text-white/50 hover:text-white transition ml-1 flex-shrink-0 text-lg leading-none"
          aria-label="Close notification"
        >
          ×
        </button>
      </div>

      {/* Progress bar */}
      {duration > 0 && (
        <div className="h-0.5 bg-white/10">
          <div
            className={`h-full ${config.bar} transition-all ease-linear`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
};

/** Container that stacks multiple toasts */
export const ToastContainer = ({ toasts, onClose }) => {
  if (!toasts?.length) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 items-end"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} {...toast} onClose={onClose} />
      ))}
    </div>
  );
};

export default Toast;
