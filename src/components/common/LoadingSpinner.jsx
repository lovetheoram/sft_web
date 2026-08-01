/**
 * =============================================================================
 * ⏳ LOADING SPINNER — Premium Glassmorphism Spinner
 * =============================================================================
 * Size variants: 'sm' | 'md' | 'lg' | 'fullscreen'
 * =============================================================================
 */

import React from 'react';

const sizeMap = {
  sm: { outer: 'w-5 h-5 border-2', container: 'p-4 space-y-2', text: 'text-xs' },
  md: { outer: 'w-8 h-8 border-3', container: 'p-6 space-y-3', text: 'text-sm' },
  lg: { outer: 'w-12 h-12 border-4', container: 'p-8 space-y-4', text: 'text-sm' },
};

export const LoadingSpinner = ({ label = 'Loading...', size = 'md' }) => {
  const s = sizeMap[size] ?? sizeMap.md;

  return (
    <div className={`flex flex-col items-center justify-center ${s.container}`}>
      {/* Gradient ring spinner */}
      <div className="relative">
        <div
          className={`${s.outer} rounded-full border-indigo-500/20 border-t-indigo-500 animate-spin`}
          style={{ borderStyle: 'solid' }}
        />
        <div
          className={`absolute inset-0 ${s.outer} rounded-full border-transparent border-r-sky-400/40 animate-spin`}
          style={{ animationDuration: '1.5s', borderStyle: 'solid' }}
        />
      </div>
      {label && (
        <p className={`${s.text} font-medium text-gray-400 animate-pulse tracking-wide`}>
          {label}
        </p>
      )}
    </div>
  );
};

/** Full-screen glassmorphism overlay variant */
export const FullscreenSpinner = ({ label = 'Loading...' }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/70 backdrop-blur-sm">
    <div className="bg-gray-900/80 border border-white/10 rounded-2xl px-10 py-8 shadow-2xl flex flex-col items-center gap-4">
      <LoadingSpinner size="lg" label={null} />
      <p className="text-sm font-semibold text-gray-300 animate-pulse tracking-wide">{label}</p>
    </div>
  </div>
);

export default LoadingSpinner;
