import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, FileText, ChevronRight, Paperclip } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import { mentorAPI } from '../../utils/api';
import { format } from 'date-fns';

export default function MentorLogs() {
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(searchParams.get('status') || 'all');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter !== 'all') params.status = filter;
      const studentId = searchParams.get('studentId');
      if (studentId) params.studentId = studentId;
      const res = await mentorAPI.getLogs(params);
      setLogs(res.data.logs);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { loadLogs(); }, [filter]);

  const filterBtns = [
    { value: 'all',      label: 'All Logs'  },
    { value: 'pending',  label: 'Pending'   },
    { value: 'approved', label: 'Approved'  },
    { value: 'rejected', label: 'Rejected'  },
  ];

  return (
    <DashboardLayout title="Student Logs">
      <div className="space-y-5 animate-in">
        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-4 w-4 text-slate-400" />
          {filterBtns.map(({ value, label }) => (
            <button key={value} onClick={() => setFilter(value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
                ${filter === value ? 'bg-emerald-800 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-300'}`}>
              {label}
            </button>
          ))}
          <span className="ml-auto text-sm text-slate-500">{logs.length} log{logs.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="card overflow-hidden">
          {loading ? <LoadingSpinner /> : logs.length === 0 ? (
            <EmptyState icon={FileText} title="No logs found" message="No logs match the current filter." />
          ) : (
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="table-header text-left">Student</th>
                  <th className="table-header text-left">Week</th>
                  <th className="table-header text-left hidden md:table-cell">Title</th>
                  <th className="table-header text-left hidden md:table-cell">Submitted</th>
                  <th className="table-header text-left">Status</th>
                  <th className="table-header text-left hidden lg:table-cell">Similarity</th>
                  <th className="table-header"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="table-cell">
                      <div>
                        <p className="font-medium text-navy-800 text-sm">{log.studentName}</p>
                        <p className="text-xs text-slate-400">{log.universityId}</p>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center">
                        <span className="text-xs font-bold text-slate-600 font-mono">W{log.weekNumber}</span>
                      </div>
                    </td>
                    <td className="table-cell hidden md:table-cell">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm text-navy-700 max-w-[180px] truncate">{log.title}</span>
                        {log.file && <Paperclip className="h-3.5 w-3.5 text-slate-400" />}
                      </div>
                    </td>
                    <td className="table-cell hidden md:table-cell text-slate-400 text-xs">
                      {format(new Date(log.createdAt), 'MMM d, yyyy')}
                    </td>
                    <td className="table-cell"><StatusBadge status={log.status} /></td>
                    <td className="table-cell hidden lg:table-cell">
                      {log.plagiarism?.similarityPercent > 0 ? (
                        <span className={`text-xs font-semibold px-2 py-1 rounded-lg ${
                          log.plagiarism.flagged ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          Similarity {log.plagiarism.similarityPercent}%
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <Link to={`/mentor/logs/${log.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 hover:text-accent-700">
                        Review <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
