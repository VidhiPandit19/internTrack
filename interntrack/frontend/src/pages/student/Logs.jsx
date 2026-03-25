import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Filter, FileText, Paperclip, ChevronRight, Lock } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import { studentAPI } from '../../utils/api';
import { format } from 'date-fns';

export default function StudentLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [internshipStatus, setInternshipStatus] = useState(null);

  const loadLogs = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (filter !== 'all') params.status = filter;
      const res = await studentAPI.getLogs(params);
      setLogs(res.data.logs);
      setPagination(res.data.pagination);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { loadLogs(1); }, [filter]);

  useEffect(() => {
    studentAPI.getInternship()
      .then((res) => setInternshipStatus(res.data?.internship?.status || null))
      .catch(() => setInternshipStatus(null));
  }, []);

  const canSubmitLog = internshipStatus === 'admin_approved';

  const filterButtons = ['all', 'pending', 'approved', 'rejected'];

  return (
    <DashboardLayout title="My Internship Logs">
      <div className="space-y-5 animate-in">
        {/* Header actions */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <span className="text-sm text-slate-500 font-medium">Filter:</span>
            <div className="flex gap-1.5">
              {filterButtons.map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all
                    ${filter === f ? 'bg-navy-800 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:border-navy-300'}`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <Link to={canSubmitLog ? '/student/logs/new' : '/student/internship/status'} className="btn-primary" title={canSubmitLog ? 'Submit new weekly log' : 'Verify your internship first'}>
            {canSubmitLog ? <Plus className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            {canSubmitLog ? 'Submit New Log' : 'Verify Internship First'}
          </Link>
        </div>

        {/* Logs */}
        <div className="card overflow-hidden">
          {loading ? <LoadingSpinner /> : logs.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No logs found"
              message={filter !== 'all' ? `No ${filter} logs found.` : 'Start submitting your weekly internship logs.'}
              action={<Link to={canSubmitLog ? '/student/logs/new' : '/student/internship/status'} className="btn-primary">{canSubmitLog ? <Plus className="h-4 w-4" /> : <Lock className="h-4 w-4" />}{canSubmitLog ? 'Submit First Log' : 'Verify Internship First'}</Link>}
            />
          ) : (
            <>
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="table-header text-left">Week</th>
                    <th className="table-header text-left">Title</th>
                    <th className="table-header text-left hidden md:table-cell">Submitted</th>
                    <th className="table-header text-left hidden md:table-cell">Marks</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left hidden lg:table-cell">Feedback</th>
                    <th className="table-header"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {logs.map(log => (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="table-cell">
                        <div className="w-9 h-9 rounded-xl bg-navy-50 border border-navy-100 flex items-center justify-center">
                          <span className="text-xs font-bold text-navy-700 font-mono">W{log.weekNumber}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-navy-800 max-w-[160px] truncate">{log.title}</span>
                          {log.file && <Paperclip className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" title="Has attachment" />}
                        </div>
                      </td>
                      <td className="table-cell hidden md:table-cell text-slate-400">
                        {format(new Date(log.createdAt), 'MMM d, yyyy')}
                      </td>
                      <td className="table-cell hidden md:table-cell">
                        {log.marks !== null
                          ? <span className="font-bold text-navy-700 bg-navy-50 px-2 py-0.5 rounded-lg text-sm">{log.marks}/100</span>
                          : <span className="text-slate-300">—</span>
                        }
                      </td>
                      <td className="table-cell"><StatusBadge status={log.status} /></td>
                      <td className="table-cell hidden lg:table-cell max-w-[200px]">
                        {log.feedback
                          ? <p className="text-xs text-slate-500 truncate">{log.feedback}</p>
                          : <span className="text-slate-300 text-xs">No feedback yet</span>
                        }
                      </td>
                      <td className="table-cell">
                        <ChevronRight className="h-4 w-4 text-slate-300" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
                  <p className="text-sm text-slate-500">{pagination.total} logs total</p>
                  <div className="flex gap-2">
                    {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                      <button key={p} onClick={() => loadLogs(p)}
                        className={`w-8 h-8 rounded-lg text-xs font-semibold ${
                          p === pagination.page ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
