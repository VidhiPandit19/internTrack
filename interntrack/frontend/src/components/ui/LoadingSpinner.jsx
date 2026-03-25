import React from 'react';

export default function LoadingSpinner({ fullScreen = false, size = 'md' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-8 w-8', lg: 'h-12 w-12' };

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white flex items-center justify-center z-50">
        <div className="text-center">
          <div className={`${sizes.lg} border-4 border-navy-100 border-t-navy-800 rounded-full animate-spin mx-auto`} />
          <p className="mt-4 text-sm text-slate-500 font-medium">Loading InternTrack…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-12">
      <div className={`${sizes[size]} border-4 border-navy-100 border-t-navy-800 rounded-full animate-spin`} />
    </div>
  );
}
