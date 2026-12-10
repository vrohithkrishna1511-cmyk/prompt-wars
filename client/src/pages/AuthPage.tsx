import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, KeyRound, Mail, Shield, Sparkles, UserCheck } from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { GlassCard } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import { isFirebaseConfigured } from '../lib/firebase';

function GoogleLogoIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthPage() {
  const [params] = useSearchParams();
  const initialMode = (params.get('mode') as 'login' | 'register' | 'forgot') || 'login';
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'finder'>('student');
  const [department, setDepartment] = useState('');

  const [resetCodeSent, setResetCodeSent] = useState(false);
  const [demoCodeHint, setDemoCodeHint] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const { login, loginWithGoogle, register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const firebaseReady = isFirebaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        addToast({ title: `Welcome back, ${user.name}`, variant: 'success' });
        navigate(user.role === 'admin' ? '/dashboard/admin' : '/dashboard');
      } else if (mode === 'register') {
        const user = await register({ name, email, password, role, department });
        addToast({ title: 'Account created successfully', variant: 'success' });
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        if (!resetCodeSent) {
          const res = await apiRequest<{ message: string; demoResetCode?: string }>(
            '/api/auth/forgot-password',
            { method: 'POST', body: JSON.stringify({ email }) }
          );
          setResetCodeSent(true);
          if (res.demoResetCode) setDemoCodeHint(res.demoResetCode);
          addToast({ title: 'Reset code ready', description: res.message, variant: 'info' });
        } else {
          await apiRequest('/api/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ email, code: resetCode, newPassword }),
          });
          addToast({ title: 'Password reset! Please sign in.', variant: 'success' });
          setMode('login');
          setResetCodeSent(false);
        }
      }
    } catch (err: any) {
      addToast({ title: 'Authentication error', description: err.message, variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!firebaseReady) {
      addToast({
        title: 'Firebase keys required in .env',
        description:
          'Add VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, and VITE_FIREBASE_APP_ID to .env, then restart dev server.',
        variant: 'warning',
      });
      return;
    }

    setLoading(true);
    try {
      const user = await loginWithGoogle(role, department);
      addToast({ title: `Signed in with Google as ${user.name}`, variant: 'success' });
      navigate(user.role === 'admin' ? '/dashboard/admin' : '/dashboard');
    } catch (err: any) {
      addToast({
        title: 'Google Sign-In failed',
        description: err.message,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, label: string) => {
    setLoading(true);
    try {
      const user = await login(demoEmail, 'Password123!');
      addToast({
        title: `Signed in as ${label}`,
        description: `Role: ${user.role.toUpperCase()}`,
        variant: 'success',
      });
      navigate(user.role === 'admin' ? '/dashboard/admin' : '/dashboard');
    } catch (err: any) {
      addToast({ title: 'Demo login failed', description: err.message, variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF4E5] dark:bg-[#181512]">
      <PublicNavbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          {/* Left Panel: Auth Form */}
          <GlassCard className="lg:col-span-7 p-6 sm:p-8 border-2 border-[#202020] shadow-brutal">
            <div className="flex gap-2 mb-6 p-1.5 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B]">
              {(['login', 'register', 'forgot'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMode(tab)}
                  className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    mode === tab
                      ? 'bg-[#202020] text-[#FFF4E5] dark:bg-[#FF6B35] dark:text-white'
                      : 'text-[#77716B] hover:text-[#202020] dark:hover:text-white'
                  }`}
                >
                  {tab === 'login' ? 'Login' : tab === 'register' ? 'Sign Up' : 'Reset'}
                </button>
              ))}
            </div>

            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#202020] dark:text-[#FFF4E5]">
              {mode === 'login'
                ? 'Welcome back to RE:CLAIM AI'
                : mode === 'register'
                ? 'Create your recovery account'
                : 'Recover your account access'}
            </h2>
            <p className="text-xs sm:text-sm text-[#77716B] dark:text-[#B8AEA4] mt-1 mb-5">
              {mode === 'login'
                ? 'Sign in with Google via Firebase or use your campus credentials.'
                : mode === 'register'
                ? 'Choose your role and continue with Google or email.'
                : 'Generate a temporary reset code to update your password.'}
            </p>

            {/* Firebase Google Authentication Button */}
            {mode !== 'forgot' && (
              <div className="mb-5 space-y-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full py-3 px-4 rounded-xl bg-white text-[#202020] border-2 border-[#202020] shadow-brutalSm hover:bg-[#FFF4E5] transition-all font-bold text-sm inline-flex items-center justify-center gap-2.5 disabled:opacity-60"
                >
                  <GoogleLogoIcon />
                  Continue with Google (Firebase)
                  {!firebaseReady && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFD6C2] border border-[#202020] font-mono">
                      Setup .env
                    </span>
                  )}
                </button>

                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-[#E8DCCB] dark:border-[#3A322B]" />
                  <span className="flex-shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-[#77716B]">
                    or with email
                  </span>
                  <div className="flex-grow border-t border-[#E8DCCB] dark:border-[#3A322B]" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Jordan Rivera"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm focus:outline-none focus:border-[#FF6B35]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1.5">Account Role</label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as 'student' | 'finder')}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm focus:outline-none focus:border-[#FF6B35]"
                      >
                        <option value="student">Student / General User</option>
                        <option value="finder">Finder / Volunteer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5">Department</label>
                      <input
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g. Engineering"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm focus:outline-none focus:border-[#FF6B35]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#77716B] absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm focus:outline-none focus:border-[#FF6B35]"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <label className="block text-xs font-bold mb-1.5">Password</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#77716B] absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm focus:outline-none focus:border-[#FF6B35]"
                    />
                  </div>
                </div>
              )}

              {mode === 'forgot' && resetCodeSent && (
                <div className="space-y-3 p-4 rounded-xl bg-[#FFD6C2] border border-[#202020]">
                  {demoCodeHint && (
                    <p className="text-xs text-[#202020] font-mono">
                      Demo Reset Code: <strong>{demoCodeHint}</strong>
                    </p>
                  )}
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="Enter 6-character reset code"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#202020] text-sm text-[#202020]"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#202020] text-sm text-[#202020]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-sunset py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading
                  ? 'Authenticating...'
                  : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                  ? 'Create Account'
                  : resetCodeSent
                  ? 'Confirm New Password'
                  : 'Send Reset Code'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </GlassCard>

          {/* Right Panel: Instant Demo Mode Access */}
          <div className="lg:col-span-5 rounded-2xl p-6 sm:p-8 flex flex-col justify-between bg-[#FFD6C2] dark:bg-[#35271E] border-2 border-[#202020] dark:border-[#E8DCCB] shadow-brutal">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C7F464] border border-[#202020] text-[#202020] text-[11px] font-bold mb-4">
                <Sparkles className="w-3.5 h-3.5" /> INSTANT DEMO MODE
              </div>
              <h3 className="font-display font-bold text-2xl text-[#202020] dark:text-[#FFF4E5]">
                One-Click Role Access
              </h3>
              <p className="text-xs text-[#202020]/80 dark:text-[#B8AEA4] mt-1.5 leading-relaxed">
                Explore preloaded AI matches, ownership verification, and the agent control room across all three roles.
              </p>

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('student@reclaim.ai', 'Aarav Mehta (Student)')}
                  className="w-full p-3.5 rounded-xl text-left bg-white dark:bg-[#221E1A] border-2 border-[#202020] hover:bg-[#FFF4E5] shadow-brutalSm transition-all flex items-center justify-between group"
                >
                  <div>
                    <p className="text-sm font-bold text-[#202020] dark:text-[#FFF4E5]">
                      Student / Owner Demo
                    </p>
                    <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">
                      student@reclaim.ai · Lost MacBook &amp; Wallet
                    </p>
                  </div>
                  <UserCheck className="w-4 h-4 text-[#FF6B35] group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('finder@reclaim.ai', 'Elena Vance (Finder)')}
                  className="w-full p-3.5 rounded-xl text-left bg-white dark:bg-[#221E1A] border-2 border-[#202020] hover:bg-[#FFF4E5] shadow-brutalSm transition-all flex items-center justify-between group"
                >
                  <div>
                    <p className="text-sm font-bold text-[#202020] dark:text-[#FFF4E5]">
                      Finder / Volunteer Demo
                    </p>
                    <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">
                      finder@reclaim.ai · Approve verifications &amp; handovers
                    </p>
                  </div>
                  <UserCheck className="w-4 h-4 text-[#3155D9] group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('admin@reclaim.ai', 'Marcus Sterling (Admin)')}
                  className="w-full p-3.5 rounded-xl text-left bg-[#202020] text-[#FFF4E5] border-2 border-[#202020] hover:bg-[#3155D9] shadow-brutalSm transition-all flex items-center justify-between group"
                >
                  <div>
                    <p className="text-sm font-bold">Administrator Demo</p>
                    <p className="text-xs text-[#B8AEA4]">
                      admin@reclaim.ai · Moderation, disputes &amp; analytics
                    </p>
                  </div>
                  <Shield className="w-4 h-4 text-[#C7F464] group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#202020]/15 text-[11px] text-[#202020]/80 dark:text-[#B8AEA4]">
              Manual password for all demo accounts: <code className="font-mono font-bold">Password123!</code>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
