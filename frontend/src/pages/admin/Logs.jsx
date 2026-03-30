import React, { useEffect, useState } from 'react';
import { FileText, Search, Filter } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import { adminAPI } from '../../utils/api';
import { format } from 'date-fns';

export default function AdminLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await adminAPI.getLogs(params);
      setLogs(res.data.logs);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { loadLogs(); }, [search, statusFilter]);

  return (
    <DashboardLayout title="All Internship Logs">
      <div className="space-y-5 animate-in">
        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              className="input-field pl-9" placeholder="Search student name or ID…" />
          </div>
          <div className="flex items-center gap-1.5">
            <Filter className="h-4 w-4 text-slate-400" />
            {['all', 'pending', 'approved', 'rejected'].map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all
                  ${statusFilter === s ? 'bg-purple-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:border-purple-300'}`}>
                {s}
              </button>
            ))}
          </div>
          <span className="text-sm text-slate-500 ml-auto">{logs.length} log{logs.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="card overflow-hidden">
          {loading ? <LoadingSpinner /> : logs.length === 0 ? (
            <EmptyState icon={FileText} title="No logs found" message="No logs match your search." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="table-header text-left">Student</th>
                    <th className="table-header text-left">Week</th>
                    <th className="table-header text-left hidden md:table-cell">Title</th>
                    <th className="table-header text-left hidden md:table-cell">Mentor</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left hidden lg:table-cell">Marks</th>
                    <th className="table-header text-left hidden lg:table-cell">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {logs.map(log => (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="table-cell">
                        <div>
                          <p className="text-sm font-medium text-navy-800">{log.studentName}</p>
                          <p className="text-xs text-slate-400">{log.universityId}</p>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center">
                          <span className="text-xs font-bold text-slate-600 font-mono">W{log.weekNumber}</span>
                        </div>
                      </td>
                      <td className="table-cell hidden md:table-cell">
                        <span className="text-sm text-navy-700 max-w-[160px] truncate block">{log.title}</span>
                      </td>
                      <td className="table-cell hidden md:table-cell text-xs text-slate-500">
                        {log.mentorName || <span className="text-slate-300">Unassigned</span>}
                      </td>
                      <td className="table-cell"><StatusBadge status={log.status} /></td>
                      <td className="table-cell hidden lg:table-cell">
                        {log.marks !== null
                          ? <span className="font-bold text-navy-700 bg-navy-50 px-2 py-0.5 rounded-lg text-sm">{log.marks}/100</span>
                          : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="table-cell hidden lg:table-cell text-xs text-slate-400">
                        {format(new Date(log.createdAt), 'MMM d, yyyy')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
