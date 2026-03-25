import React from 'react';
import { GraduationCap } from 'lucide-react';

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-800 to-navy-700 flex">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] p-12 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 rounded-full bg-accent-400 blur-3xl" />
          <div className="absolute bottom-20 right-10 w-80 h-80 rounded-full bg-navy-400 blur-3xl" />
        </div>

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-white/15 rounded-2xl flex items-center justify-center">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-white font-bold font-display text-xl leading-none">InternTrack</h1>
              <p className="text-white/50 text-xs mt-0.5">University Management System</p>
            </div>
          </div>
        </div>

        <div className="relative space-y-6">
          <div>
            <h2 className="text-4xl font-bold text-white font-display leading-tight">
              Streamline your<br />
              <span className="text-accent-300">internship</span><br />
              evaluations.
            </h2>
            <p className="mt-4 text-white/60 text-base leading-relaxed max-w-sm">
              A unified platform for students, mentors, and coordinators to manage, track, and evaluate internship progress.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {[
              { value: '500+', label: 'Students' },
              { value: '50+',  label: 'Mentors'  },
              { value: '98%',  label: 'Approval' },
            ].map(({ value, label }) => (
              <div key={label} className="bg-white/10 rounded-2xl p-4 text-center">
                <p className="text-2xl font-bold text-white font-display">{value}</p>
                <p className="text-xs text-white/60 mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-3">
          <div className="flex -space-x-2">
            {['S', 'M', 'A'].map((l, i) => (
              <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-400 to-navy-400 border-2 border-navy-800 flex items-center justify-center">
                <span className="text-white text-xs font-bold">{l}</span>
              </div>
            ))}
          </div>
          <p className="text-white/50 text-sm">Trusted by universities across the country</p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8">
          {/* Mobile Logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-navy-800 rounded-xl flex items-center justify-center">
              <GraduationCap className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-navy-900 font-display">InternTrack</span>
          </div>

          {(title || subtitle) && (
            <div className="mb-7">
              {title && <h2 className="text-2xl font-bold text-navy-900 font-display">{title}</h2>}
              {subtitle && <p className="text-slate-500 text-sm mt-1">{subtitle}</p>}
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
