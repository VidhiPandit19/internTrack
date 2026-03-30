import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Mail, RefreshCw, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthLayout from '../components/layout/AuthLayout';
import { authAPI } from '../utils/api';

export default function OTPVerificationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const userId = searchParams.get('userId');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [verified, setVerified] = useState(false);
  const inputs = useRef([]);

  useEffect(() => {
    if (!userId) navigate('/register');
  }, [userId, navigate]);

  useEffect(() => {
    if (cooldown > 0) {
      const t = setTimeout(() => setCooldown(c => c - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [cooldown]);

  const handleChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[i] = val.slice(-1);
    setOtp(next);
    if (val && i < 5) inputs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) inputs.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft' && i > 0) inputs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) inputs.current[i + 1]?.focus();
  };

  const handlePaste = (e) => {
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (paste.length === 6) {
      setOtp(paste.split(''));
      inputs.current[5]?.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) { toast.error('Please enter the 6-digit OTP.'); return; }
    setLoading(true);
    try {
      await authAPI.verifyOTP({ userId, otp: code });
      setVerified(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP.');
      setOtp(['', '', '', '', '', '']);
      inputs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setResending(true);
    try {
      await authAPI.resendOTP({ userId });
      toast.success('New OTP sent to your email.');
      setCooldown(60);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend OTP.');
    } finally {
      setResending(false);
    }
  };

  if (verified) {
    return (
      <AuthLayout>
        <div className="text-center py-8 animate-in">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="h-10 w-10 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-bold text-navy-900 font-display mb-2">Email Verified!</h2>
          <p className="text-slate-500 text-sm">
            Your email has been verified. Your account is now pending admin approval.<br />
            You'll receive an email when it's approved.
          </p>
          <p className="text-xs text-slate-400 mt-4">Redirecting to login…</p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Verify your email" subtitle="We sent a 6-digit OTP to your email address">
      <div className="text-center mb-6">
        <div className="w-14 h-14 bg-navy-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Mail className="h-7 w-7 text-navy-700" />
        </div>
        <p className="text-sm text-slate-500">Enter the 6-digit code sent to your university email</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* OTP Inputs */}
        <div className="flex justify-center gap-2.5">
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={el => inputs.current[i] = el}
              type="text"
              inputMode="numeric"
              value={digit}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
              onPaste={handlePaste}
              maxLength={1}
              className={`w-11 h-13 text-center text-xl font-bold font-mono border-2 rounded-xl
                focus:outline-none focus:ring-0 transition-all
                ${digit ? 'border-navy-800 bg-navy-50 text-navy-900' : 'border-slate-200 bg-white text-slate-900'}
                focus:border-navy-600`}
              style={{ height: '52px' }}
            />
          ))}
        </div>

        <button type="submit" disabled={loading || otp.join('').length < 6} className="btn-primary w-full py-3">
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              Verifying…
            </span>
          ) : 'Verify Email'}
        </button>

        <div className="text-center">
          <p className="text-sm text-slate-500">
            Didn't receive the code?{' '}
            <button type="button" onClick={handleResend} disabled={resending || cooldown > 0}
              className="text-navy-700 font-semibold hover:text-navy-900 disabled:text-slate-400 disabled:cursor-not-allowed inline-flex items-center gap-1">
              {resending && <RefreshCw className="h-3 w-3 animate-spin" />}
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
            </button>
          </p>
        </div>

        <div className="text-center">
          <Link to="/login" className="text-sm text-slate-400 hover:text-slate-600">
            ← Back to login
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
