import React from 'react';
import { CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react';

const configs = {
  approved: { cls: 'badge-approved', Icon: CheckCircle, label: 'Approved' },
  pending:  { cls: 'badge-pending',  Icon: Clock,        label: 'Pending'  },
  rejected: { cls: 'badge-rejected', Icon: XCircle,      label: 'Rejected' },
  info:     { cls: 'badge-info',     Icon: AlertCircle,  label: 'Info'     },
  mentor_approved: { cls: 'badge-approved', Icon: CheckCircle, label: 'Mentor Approved' },
  mentor_rejected: { cls: 'badge-rejected', Icon: XCircle, label: 'Mentor Rejected' },
  admin_approved: { cls: 'badge-approved', Icon: CheckCircle, label: 'Verified' },
  admin_rejected: { cls: 'badge-rejected', Icon: XCircle, label: 'Admin Rejected' },
};

export default function StatusBadge({ status, className = '' }) {
  const cfg = configs[status] || configs.pending;
  return (
    <span className={`${cfg.cls} ${className}`}>
      <cfg.Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}
