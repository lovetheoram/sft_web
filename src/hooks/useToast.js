/**
 * =============================================================================
 * 🔔 useToast — Toast Queue Management Hook
 * =============================================================================
 * Usage:
 *   const { toasts, dismissToast, toast } = useToast();
 *   toast.success('Saved!');
 *   toast.error('Something went wrong', { duration: 6000 });
 *
 *   // In JSX:
 *   <ToastContainer toasts={toasts} onClose={dismissToast} />
 * =============================================================================
 */

import { useState, useCallback } from 'react';

const MAX_TOASTS = 3;

/**
 * @typedef {Object} ToastItem
 * @property {string} id
 * @property {string} message
 * @property {'success'|'error'|'warning'|'info'} type
 * @property {number} duration - ms before auto-dismiss (0 = no auto-dismiss)
 */

const useToast = () => {
  const [toasts, setToasts] = useState([]);

  /**
   * Add a toast to the queue.
   * @param {string} message
   * @param {'success'|'error'|'warning'|'info'} type
   * @param {{duration?: number}} options
   */
  const addToast = useCallback((message, type = 'info', { duration = 4000 } = {}) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => {
      const next = [...prev, { id, message, type, duration }];
      // Keep only the last MAX_TOASTS toasts
      return next.length > MAX_TOASTS ? next.slice(next.length - MAX_TOASTS) : next;
    });
    return id;
  }, []);

  /**
   * Remove a toast by ID.
   * @param {string} id
   */
  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /** Convenience methods */
  const toast = {
    success: (msg, opts) => addToast(msg, 'success', opts),
    error:   (msg, opts) => addToast(msg, 'error',   { duration: 6000, ...opts }),
    warning: (msg, opts) => addToast(msg, 'warning', opts),
    info:    (msg, opts) => addToast(msg, 'info',    opts),
  };

  return { toasts, dismissToast, toast };
};

export default useToast;
