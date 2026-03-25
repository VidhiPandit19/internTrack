import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FileText, Users, UserCheck, Menu, X,
  LogOut, Bell, GraduationCap, ChevronRight, Shield, BookOpen,
  CheckCircle2, AlertTriangle, AlertCircle, Info,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { studentAPI, mentorAPI } from '../../utils/api';

const navConfigs = {
  student: [
    { to: '/student',           icon: LayoutDashboard, label: 'Dashboard'    },
    { to: '/student/internship/register', icon: BookOpen, label: 'Internship Setup' },
    { to: '/student/internship/status', icon: Shield, label: 'Verification Status' },
    { to: '/student/logs',      icon: FileText,        label: 'My Logs'      },
    { to: '/student/logs/new',  icon: BookOpen,        label: 'Submit Log'   },
  ],
  mentor: [
    { to: '/mentor',            icon: LayoutDashboard, label: 'Dashboard'    },
    { to: '/mentor/students',   icon: Users,           label: 'My Students'  },
    { to: '/mentor/internships',icon: Shield,          label: 'Verify Internships' },
    { to: '/mentor/logs',       icon: FileText,        label: 'Review Logs'  },
  ],
  admin: [
    { to: '/admin',             icon: LayoutDashboard, label: 'Dashboard'    },
    { to: '/admin/users',       icon: Users,           label: 'Users'        },
    { to: '/admin/mentors',     icon: UserCheck,       label: 'Mentors'      },
    { to: '/admin/internships', icon: Shield,          label: 'Internships'  },
    { to: '/admin/logs',        icon: FileText,        label: 'All Logs'     },
  ],
};

const roleColors = {
  student: { bg: 'bg-navy-800',   dot: 'bg-accent-400', label: 'Student'  },
  mentor:  { bg: 'bg-emerald-800',dot: 'bg-emerald-400',label: 'Mentor'   },
  admin:   { bg: 'bg-purple-900', dot: 'bg-purple-400', label: 'Admin'    },
};

export default function DashboardLayout({ children, title }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const notificationRef = useRef(null);

  const navItems = navConfigs[user?.role] || [];
  const rc = roleColors[user?.role] || roleColors.student;

  const notificationsAPI = user?.role === 'student' ? studentAPI : mentorAPI;

  const fetchNotifications = async () => {
    try {
      if (user?.role === 'admin') return;
      const res = await notificationsAPI.getNotifications();
      const items = res.data.notifications || [];
      setNotifications(items);
      setUnreadCount(items.filter((n) => !n.isRead).length);
    } catch {
      setNotifications([]);
      setUnreadCount(0);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [user, location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationOpen(false);
      }
    };

    if (notificationOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [notificationOpen]);

  const getNotificationIcon = (type) => {
    if (type === 'success') {
      return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
    }
    if (type === 'warning') {
      return <AlertTriangle className="h-4 w-4 text-amber-500" />;
    }
    if (type === 'error') {
      return <AlertCircle className="h-4 w-4 text-rose-600" />;
    }
    return <Info className="h-4 w-4 text-blue-600" />;
  };

  const handleMarkAllRead = async () => {
    const previous = notifications;
    setNotifications((curr) => curr.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    try {
      await notificationsAPI.markNotificationsRead();
    } catch {
      setNotifications(previous);
      setUnreadCount(previous.filter((n) => !n.isRead).length);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login', { replace: true });
  };

  const Sidebar = ({ mobile = false }) => (
    <aside className={`flex flex-col h-full ${mobile ? '' : 'w-64'}`}>
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center">
            <GraduationCap className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold font-display text-base leading-none">InternTrack</h1>
            <p className="text-white/50 text-xs mt-0.5">Management System</p>
          </div>
        </div>
      </div>

      {/* Role Badge */}
      <div className="px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10">
          <div className={`w-2 h-2 rounded-full ${rc.dot} animate-pulse`} />
          <span className="text-white/80 text-xs font-medium">{rc.label} Portal</span>
        </div>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              onClick={() => mobile && setSidebarOpen(false)}
              className={`sidebar-link ${active ? 'active' : ''}`}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              <span>{label}</span>
              {active && <ChevronRight className="h-3.5 w-3.5 ml-auto opacity-60" />}
            </Link>
          );
        })}
      </nav>

      {/* User Info */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/10 mb-3">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-sm font-display">
              {user?.name?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="overflow-hidden">
            <p className="text-white text-sm font-medium truncate leading-none">{user?.name}</p>
            <p className="text-white/50 text-xs mt-0.5 truncate">{user?.email}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="sidebar-link w-full text-red-300 hover:text-red-200 hover:bg-red-900/30">
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <div className={`hidden lg:flex flex-col w-64 ${rc.bg} flex-shrink-0`}>
        <Sidebar />
      </div>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className={`absolute left-0 top-0 bottom-0 w-72 ${rc.bg} z-10 flex flex-col`}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <span className="text-white font-bold font-display">InternTrack</span>
              <button onClick={() => setSidebarOpen(false)} className="text-white/60 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-slate-100 px-6 py-3.5 flex items-center gap-4 flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-400 hover:text-navy-800">
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex-1">
            <h2 className="text-base font-semibold text-navy-900 font-display">{title}</h2>
          </div>

          <div className="flex items-center gap-3">
            {user?.role !== 'admin' && (
              <div ref={notificationRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationOpen((prev) => !prev)}
                  className="relative text-slate-400 hover:text-navy-800 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                </button>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}

                {notificationOpen && (
                  <div className="absolute right-0 mt-3 w-[340px] max-w-[85vw] bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/70">
                      <h3 className="text-sm font-semibold text-navy-900">Notifications</h3>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-10 text-center">
                          <p className="text-sm font-medium text-slate-600">All caught up!</p>
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`px-4 py-3 border-b border-slate-100 last:border-b-0 ${
                              n.isRead ? 'bg-white' : 'bg-blue-50/60'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="mt-0.5">{getNotificationIcon(n.type)}</div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-semibold text-navy-900 truncate">{n.title}</p>
                                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />}
                                </div>
                                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                                <p className="text-[11px] text-slate-400 mt-1">
                                  {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-1.5 border border-slate-100">
              <div className={`w-6 h-6 rounded-md ${rc.bg} flex items-center justify-center`}>
                <span className="text-white font-bold text-xs">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-sm font-medium text-navy-800 hidden sm:block">{user?.name}</span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto px-6 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
