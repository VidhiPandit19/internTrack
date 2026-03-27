import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthLayout from '../components/layout/AuthLayout';
import { authAPI } from '../utils/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState('');
  const [devNote, setDevNote] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.forgotPassword({ email });
      setDevResetUrl(res?.data?.dev?.resetUrl || '');
      setDevNote(res?.data?.dev?.note || '');
      setSent(true);
    } catch {
      toast.error('Failed to send reset email.');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle="Password reset link sent">
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Mail className="h-8 w-8 text-emerald-600" />
          </div>
          <p className="text-slate-500 text-sm mb-6">
            If an account with <strong className="text-navy-800">{email}</strong> exists, a password reset link has been sent.
            Check your inbox and spam folder.
          </p>
          {devResetUrl && (
            <div className="mb-4 text-left bg-amber-50 border border-amber-200 rounded-xl p-3">
              <p className="text-xs font-semibold text-amber-800 mb-1">Development Reset Link</p>
              <a
                href={devResetUrl}
                className="text-xs break-all text-amber-700 underline"
                target="_blank"
                rel="noreferrer"
              >
                {devResetUrl}
              </a>
            </div>
          )}
          {devNote && (
            <p className="text-xs text-amber-700 mb-4">{devNote}</p>
          )}
          <Link to="/login" className="btn-primary w-full justify-center">Back to Login</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot password?" subtitle="Enter your email to receive a reset link">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label">Email Address</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            className="input-field" placeholder="you@university.edu" required />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              Sending…
            </span>
          ) : (
            <span className="flex items-center gap-2"><Send className="h-4 w-4" />Send Reset Link</span>
          )}
        </button>
        <p className="text-center text-sm text-slate-500">
          <Link to="/login" className="text-navy-700 font-semibold">← Back to login</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
