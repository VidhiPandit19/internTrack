import React from 'react';
import { FileX } from 'lucide-react';

export default function EmptyState({ icon: Icon = FileX, title = 'No data found', message = '', action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
        <Icon className="h-8 w-8 text-slate-400" />
      </div>
      <h3 className="text-base font-semibold text-navy-800 font-display">{title}</h3>
      {message && <p className="text-sm text-slate-500 mt-1 max-w-xs">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
