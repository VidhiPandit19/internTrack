import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileText, Clock, CheckCircle, Search } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import { mentorAPI } from '../../utils/api';

export default function MentorStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    mentorAPI.getStudents()
      .then(r => setStudents(r.data.students))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.universityId?.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout title="My Students">
      <div className="space-y-5 animate-in">
        {/* Search */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              className="input-field pl-9" placeholder="Search students…"
            />
          </div>
          <div className="text-sm text-slate-500">{filtered.length} student{filtered.length !== 1 ? 's' : ''}</div>
        </div>

        {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
          <EmptyState icon={Users} title="No students found"
            message={search ? 'No students match your search.' : 'No students are assigned to you yet. Contact admin.'} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(s => {
              const progress = s.totalLogs > 0 ? Math.round((s.approvedLogs / 12) * 100) : 0;
              return (
                <div key={s.id} className="card p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-navy-100 flex items-center justify-center flex-shrink-0">
                      <span className="font-bold text-navy-700 text-base">{s.name?.charAt(0)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-navy-900 text-sm truncate">{s.name}</p>
                      <p className="text-xs text-slate-500 truncate">{s.universityId}</p>
                      {s.department && <p className="text-xs text-slate-400">{s.department}</p>}
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-500">Progress</span>
                      <span className="font-semibold text-navy-700">{progress}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-navy-600 rounded-full transition-all" style={{ width: `${progress}%` }} />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[
                      { label: 'Total', value: s.totalLogs || 0, icon: FileText, color: 'text-slate-600' },
                      { label: 'Pending', value: s.pendingLogs || 0, icon: Clock, color: 'text-amber-600' },
                      { label: 'Approved', value: s.approvedLogs || 0, icon: CheckCircle, color: 'text-emerald-600' },
                    ].map(({ label, value, icon: Icon, color }) => (
                      <div key={label} className="text-center p-2 bg-slate-50 rounded-xl">
                        <Icon className={`h-3.5 w-3.5 mx-auto mb-0.5 ${color}`} />
                        <p className="text-base font-bold text-navy-800">{value}</p>
                        <p className="text-xs text-slate-400">{label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Link to={`/mentor/logs?studentId=${s.id}`}
                      className="btn-secondary w-full justify-center text-xs py-2">
                      View Logs
                    </Link>
                    <Link to={`/mentor/students/${s.id}/evaluation`}
                      className="btn-primary w-full justify-center text-xs py-2">
                      Evaluate
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
