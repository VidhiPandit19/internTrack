import React from 'react';

export default function StatCard({ icon: Icon, label, value, color = 'navy', trend, className = '' }) {
  const colorMap = {
    navy:    { bg: 'bg-navy-50',    icon: 'text-navy-600',    border: 'border-navy-100'    },
    emerald: { bg: 'bg-emerald-50', icon: 'text-emerald-600', border: 'border-emerald-100' },
    amber:   { bg: 'bg-amber-50',   icon: 'text-amber-600',   border: 'border-amber-100'   },
    red:     { bg: 'bg-red-50',     icon: 'text-red-600',     border: 'border-red-100'     },
    blue:    { bg: 'bg-blue-50',    icon: 'text-blue-600',    border: 'border-blue-100'    },
    purple:  { bg: 'bg-purple-50',  icon: 'text-purple-600',  border: 'border-purple-100'  },
  };
  const c = colorMap[color] || colorMap.navy;

  return (
    <div className={`stat-card animate-in ${className}`}>
      <div className="flex items-start justify-between">
        <div className={`p-2.5 rounded-xl ${c.bg} border ${c.border}`}>
          <Icon className={`h-5 w-5 ${c.icon}`} />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-navy-900 font-display">{value}</p>
        <p className="text-xs text-slate-500 font-medium mt-0.5">{label}</p>
      </div>
    </div>
  );
}
