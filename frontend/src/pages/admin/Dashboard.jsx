import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, UserCheck, FileText, Clock, AlertCircle, UserX,
  TrendingUp, ChevronRight
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { adminAPI } from '../../utils/api';
import { formatDistanceToNow } from 'date-fns';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getDashboard()
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardLayout title="Admin Dashboard"><LoadingSpinner /></DashboardLayout>;

  const { stats, recentLogs } = data || {};

  const chartData = [
    { name: 'Students', value: stats?.students || 0, color: '#1e3a5f' },
    { name: 'Mentors', value: stats?.mentors || 0, color: '#059669' },
    { name: 'Total Logs', value: stats?.totalLogs || 0, color: '#3b9bf5' },
    { name: 'Pending Logs', value: stats?.pendingLogs || 0, color: '#f59e0b' },
  ];

  return (
    <DashboardLayout title="Admin Dashboard">
      <div className="space-y-6 animate-in">
        {/* Alert banners */}
        <div className="space-y-2">
          {stats?.pendingUsers > 0 && (
            <div className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-xl animate-in">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
                <p className="text-sm font-medium text-amber-800">
                  <strong>{stats.pendingUsers}</strong> user{stats.pendingUsers > 1 ? 's' : ''} waiting for approval
                </p>
              </div>
              <Link to="/admin/users?status=pending" className="text-xs font-semibold text-amber-700 hover:text-amber-900 flex items-center gap-1">
                Review <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
          {stats?.unassignedStudents > 0 && (
            <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-xl animate-in stagger-1">
              <div className="flex items-center gap-2.5">
                <UserX className="h-5 w-5 text-blue-600 flex-shrink-0" />
                <p className="text-sm font-medium text-blue-800">
                  <strong>{stats.unassignedStudents}</strong> student{stats.unassignedStudents > 1 ? 's' : ''} without a mentor
                </p>
              </div>
              <Link to="/admin/users?role=student" className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1">
                Assign <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard icon={Users}     label="Total Students"    value={stats?.students || 0}          color="navy"    className="stagger-1" />
          <StatCard icon={UserCheck} label="Total Mentors"     value={stats?.mentors || 0}           color="emerald" className="stagger-2" />
          <StatCard icon={FileText}  label="Total Logs"        value={stats?.totalLogs || 0}         color="blue"    className="stagger-3" />
          <StatCard icon={Clock}     label="Pending Logs"      value={stats?.pendingLogs || 0}       color="amber"   className="stagger-4" />
          <StatCard icon={AlertCircle} label="Pending Approvals" value={stats?.pendingUsers || 0}   color="red"     className="stagger-4" />
          <StatCard icon={UserX}     label="Unassigned"        value={stats?.unassignedStudents || 0} color="purple" className="stagger-4" />
        </div>

        <div className="grid lg:grid-cols-5 gap-6">
          {/* Chart */}
          <div className="lg:col-span-2 card p-6">
            <h3 className="font-semibold text-navy-900 font-display mb-5">Overview</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Recent activity */}
          <div className="lg:col-span-3 card">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-navy-900 font-display">Recent Log Activity</h3>
              <Link to="/admin/logs" className="text-xs text-accent-600 font-medium hover:text-accent-700">View all →</Link>
            </div>
            {recentLogs?.length ? (
              <div className="divide-y divide-slate-50">
                {recentLogs.map(log => (
                  <div key={log.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50/50 transition-colors">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-slate-600 font-mono">W{log.weekNumber}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy-800 truncate">{log.studentName}</p>
                      <p className="text-xs text-slate-400">{log.universityId} · {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}</p>
                    </div>
                    <StatusBadge status={log.status} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-6 py-12 text-center text-sm text-slate-400">No recent activity.</div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">Quick Actions</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { to: '/admin/users?status=pending', label: 'Approve Users',    icon: UserCheck, color: 'bg-amber-50 border-amber-100 text-amber-700 hover:bg-amber-100' },
              { to: '/admin/users?role=student',   label: 'Assign Mentors',   icon: Users,     color: 'bg-blue-50 border-blue-100 text-blue-700 hover:bg-blue-100' },
              { to: '/admin/logs',                 label: 'View All Logs',    icon: FileText,  color: 'bg-navy-50 border-navy-100 text-navy-700 hover:bg-navy-100' },
              { to: '/admin/mentors',              label: 'Manage Mentors',   icon: TrendingUp,color: 'bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100' },
            ].map(({ to, label, icon: Icon, color }) => (
              <Link key={to} to={to}
                className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${color}`}>
                <Icon className="h-5 w-5 flex-shrink-0" />
                <span className="text-sm font-semibold">{label}</span>
                <ChevronRight className="h-4 w-4 ml-auto opacity-50" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
