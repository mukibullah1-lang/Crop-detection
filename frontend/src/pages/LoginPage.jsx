import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, ArrowRight, KeyRound, X, Sprout, ShieldCheck } from 'lucide-react';
import loginBg from '../assets/images/login-bg.jpg';
import Logo from '../components/Logo';
import { useAuth } from '../services/AuthContext';
import { useToast } from '../components/ToastContext';
import api from '../services/api';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState(1);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devCodeHint, setDevCodeHint] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      const target = location.state?.from?.pathname || '/dashboard';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password, rememberMe);
      addToast('Welcome back to TITANS!', 'success');
      const target = location.state?.from?.pathname || '/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail.trim() });
      addToast(data.message, 'info');
      if (data.dev_reset_code) {
        setDevCodeHint(data.dev_reset_code);
      }
      setResetStep(2);
    } catch (err) {
      addToast(err.response?.data?.error || 'Could not process reset request.', 'error');
    } finally {
      setResetLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: resetEmail.trim(),
        code: resetCode.trim(),
        new_password: newPassword,
      });
      addToast(data.message, 'success');
      setForgotOpen(false);
      setResetStep(1);
      setResetCode('');
      setNewPassword('');
      setDevCodeHint('');
    } catch (err) {
      addToast(err.response?.data?.error || 'Password reset failed.', 'error');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Full-screen Agriculture Background */}
      <img
        src={loginBg}
        alt="Lush smart agriculture fields at sunrise"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-forest-950/90 via-forest-900/75 to-emerald-950/80 backdrop-blur-[2px]" />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Brand Story Panel */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-6 text-white space-y-6 px-2"
        >
          <Logo light size="lg" showTagline />
          <div className="space-y-3 pt-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-sun-200 text-xs font-semibold tracking-wide">
              <Sprout className="w-3.5 h-3.5" />
              Universal AI Crop Diagnostics & Smart Advisory
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Welcome to <span className="text-sun-300">TITANS</span>
            </h1>
            <p className="text-emerald-100/90 text-base sm:text-lg leading-relaxed max-w-lg">
              Upload any crop, leaf, fruit, or plant photo for real-time Vision AI disease diagnosis, organic &amp; chemical remedies, irrigation plans, and 24/7 intelligent chat.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 max-w-md">
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <p className="text-sun-200 font-bold text-lg">20+ Crops</p>
              <p className="text-xs text-emerald-100/80">Grains, fruits, vegetables &amp; spices</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <p className="text-sun-200 font-bold text-lg">Grok + Vision AI</p>
              <p className="text-xs text-emerald-100/80">Real diagnosis &amp; general assistant</p>
            </div>
          </div>
        </motion.div>

        {/* Right Login Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="lg:col-span-6 bg-cream-50/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-6 sm:p-9"
        >
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-forest-900">Sign in to your farm hub</h2>
            <p className="text-sm text-forest-700/80 mt-1">
              Access your crop diagnostics, reports, and TITANS AI assistant.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4.5 h-4.5 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="farmer@titansagri.com"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm text-forest-900 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4.5 h-4.5 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-11 pr-11 py-3 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm text-forest-900 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-forest-700/70 hover:text-forest-900"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-forest-800 font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setForgotOpen(true);
                }}
                className="text-emerald-700 hover:text-emerald-900 font-semibold hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-forest-800 to-emerald-600 hover:from-forest-900 hover:to-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {submitting ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Login to TITANS</span>
                  <ArrowRight className="w-4.5 h-4.5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
            <span className="text-forest-700/80">New to TITANS Smart Agriculture?</span>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 font-bold text-emerald-700 hover:text-emerald-900 px-3.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 transition-colors"
            >
              Create an Account
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-forest-700/60">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Protected MySQL session • Your crop data stays private</span>
          </div>
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {forgotOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-950/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-emerald-100"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-forest-900 font-bold text-lg">
                  <KeyRound className="w-5 h-5 text-emerald-600" />
                  <span>Reset Password</span>
                </div>
                <button onClick={() => setForgotOpen(false)} className="p-1 text-forest-700 hover:text-forest-900">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {resetStep === 1 ? (
                <form onSubmit={handleRequestReset} className="space-y-4">
                  <p className="text-sm text-forest-700">
                    Enter your registered email address to generate a temporary password reset code.
                  </p>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
                  />
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
                  >
                    {resetLoading ? 'Generating...' : 'Generate Reset Code'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="space-y-3.5">
                  {devCodeHint && (
                    <div className="p-3 rounded-xl bg-sun-100 border border-sun-300 text-xs text-forest-900">
                      Local Dev Reset Code: <strong className="font-mono text-sm">{devCodeHint}</strong>
                    </div>
                  )}
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="6-character reset code"
                    className="w-full px-4 py-2.5 rounded-xl border border-emerald-200 text-sm uppercase tracking-widest font-mono"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 characters)"
                    className="w-full px-4 py-2.5 rounded-xl border border-emerald-200 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-full py-2.5 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-semibold text-sm"
                  >
                    {resetLoading ? 'Updating...' : 'Confirm Password Reset'}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
