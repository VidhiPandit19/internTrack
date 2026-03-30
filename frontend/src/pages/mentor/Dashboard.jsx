import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileText, Clock, CheckCircle, ChevronRight } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import { mentorAPI } from '../../utils/api';
import { formatDistanceToNow } from 'date-fns';

export default function MentorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mentorAPI.getDashboard()
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardLayout title="Mentor Dashboard"><LoadingSpinner /></DashboardLayout>;

  const { stats, students, recentLogs, notifications } = data || {};

  return (
    <DashboardLayout title="Mentor Dashboard">
      <div className="space-y-6 animate-in">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users}       label="Assigned Students" value={stats?.totalStudents || 0}  color="navy"    />
          <StatCard icon={FileText}    label="Total Logs"        value={stats?.totalLogs || 0}      color="blue"    />
          <StatCard icon={Clock}       label="Pending Reviews"   value={stats?.pendingReviews || 0} color="amber"   />
          <StatCard icon={CheckCircle} label="Approved Logs"     value={stats?.approvedLogs || 0}   color="emerald" />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Pending logs */}
          <div className="lg:col-span-2 card">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-navy-900 font-display">Recent Submissions</h3>
              <Link to="/mentor/logs?status=pending" className="text-xs text-accent-600 font-medium hover:text-accent-700">
                View all →
              </Link>
            </div>
            {recentLogs?.length ? (
              <div className="divide-y divide-slate-50">
                {recentLogs.map(log => (
                  <Link to={`/mentor/logs/${log.id}`} key={log.id}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors group">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-slate-600 font-mono">W{log.weekNumber}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy-800 truncate">{log.title || `Week ${log.weekNumber} Log`}</p>
                      <p className="text-xs text-slate-400">
                        {log.studentName} · {log.universityId} · {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <StatusBadge status={log.status} />
                      <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState icon={FileText} title="No recent submissions" message="Your students haven't submitted any logs yet." />
            )}
          </div>

          {/* Right column */}
          <div className="space-y-4">
            {/* My Students */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-navy-900 font-display text-sm">My Students</h3>
                <Link to="/mentor/students" className="text-xs text-accent-600 font-medium">View all</Link>
              </div>
              {students?.length ? (
                <div className="space-y-2">
                  {students.slice(0, 5).map(s => (
                    <div key={s.id} className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-navy-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-navy-700">{s.name?.charAt(0)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-navy-800 truncate">{s.name}</p>
                        <p className="text-xs text-slate-400 truncate">{s.universityId}</p>
                      </div>
                    </div>
                  ))}
                  {students.length > 5 && (
                    <p className="text-xs text-slate-400 pt-1">+{students.length - 5} more students</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No students assigned yet.</p>
              )}
            </div>

            {/* Notifications */}
            <div className="card p-5">
              <h3 className="font-semibold text-navy-900 font-display text-sm mb-3">Notifications</h3>
              {notifications?.length ? (
                <div className="space-y-2">
                  {notifications.map(n => (
                    <div key={n.id} className={`p-3 rounded-xl text-xs border ${
                      n.isRead ? 'bg-slate-50 border-slate-100 text-slate-500' : 'bg-emerald-50 border-emerald-100 text-emerald-800'
                    }`}>
                      <p className="font-semibold">{n.title}</p>
                      <p className="mt-0.5 text-slate-500">{n.message}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No notifications.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
