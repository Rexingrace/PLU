import React, { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  User,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { PluLogo } from '../components/common/PluLogo';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

interface LoginViewProps {
  onBackToPublic?: () => void;
}

const SUPABASE_AUTH_CONFIGURED = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) && import.meta.env.VITE_AUTH_MODE !== 'api';

export const LoginView: React.FC<LoginViewProps> = ({ onBackToPublic }) => {
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    if (window.location.hash.includes('type=recovery')) {
      setRecoveryMode(true);
      setResetMessage('Choose a new password for your PLU account.');
    }
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setResetMode(false);
        setErrorMessage('');
        setResetMessage('Choose a new password for your PLU account.');
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    const result = await login(username, password, rememberMe);
    if (!result.success) {
      setErrorMessage(result.error || 'Invalid credentials.');
    }
    setIsLoading(false);
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setResetMessage('');
    if (!supabase || !SUPABASE_AUTH_CONFIGURED) {
      setErrorMessage('Password recovery is not configured. Contact the system administrator.');
      return;
    }
    const email = username.trim().toLowerCase();
    if (!email.includes('@')) {
      setErrorMessage('Enter the official email address for your PLU account.');
      return;
    }
    setIsLoading(true);
    // Supabase must return production users to the deployed portal, never localhost.
    // Keep localhost only for local development.
    const authRedirectUrl = import.meta.env.DEV
      ? window.location.origin
      : 'https://plu.pprms.workers.dev';
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: authRedirectUrl,
    });
    if (error) setErrorMessage(error.message);
    else setResetMessage('If this email belongs to a PLU account, a password-reset link has been sent. Check your inbox and spam folder.');
    setIsLoading(false);
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setResetMessage('');
    if (!supabase) {
      setErrorMessage('Supabase is not configured.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage('Use a password with at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('The passwords do not match.');
      return;
    }
    setIsLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setErrorMessage(error.message);
      setIsLoading(false);
      return;
    }
    await supabase.auth.signOut();
    setRecoveryMode(false);
    setResetMode(false);
    setPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setResetMessage('Your password has been updated. Sign in using your new password.');
    setIsLoading(false);
  };

  const handleQuickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden font-sans">
      {/* Background Patriotic Glow */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-900/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Card */}
      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-5">
        {/* Back to Public link */}
        {onBackToPublic && (
          <button
            type="button"
            onClick={onBackToPublic}
            className="text-xs text-slate-400 hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer pb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>&larr; Back to Public PLU Website</span>
          </button>
        )}

        {/* Emblem & Branding */}
        <div className="text-center space-y-1.5">
          <PluLogo size={80} className="mx-auto" />
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase mt-2">
            PLU GROUND CADRE
          </h1>
          <p className="text-xs font-bold text-amber-400 tracking-wider">
            Party Recruitment & Performance Management System (PPRMS)
          </p>
          <p className="text-[11px] text-slate-400 italic">
            &quot;Never seek war over peace&quot;
          </p>
        </div>

        {/* Error Alert */}
        {resetMessage && (
          <div className="p-3 bg-blue-950/60 border border-blue-800 rounded-xl text-xs text-blue-200" role="status">
            {resetMessage}
          </div>
        )}
        {errorMessage && (
          <div className="p-3 bg-red-950/80 border border-red-800 rounded-xl text-xs text-red-300 flex items-start gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {(!import.meta.env.DEV || import.meta.env.VITE_AUTH_MODE === 'api') && (
          <div className="p-3 bg-blue-950/60 border border-blue-800 rounded-xl text-xs text-blue-200" role="status">
            Sign-in is handled by Supabase Auth. Use the official email address assigned to your PLU account.
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={recoveryMode ? handlePasswordUpdate : resetMode ? handleResetRequest : handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block text-slate-300 font-bold mb-1">
              {SUPABASE_AUTH_CONFIGURED ? 'Official PLU Email' : 'Cadre Username or Official Email'}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                autoComplete={SUPABASE_AUTH_CONFIGURED ? 'email' : 'username'}
                placeholder={SUPABASE_AUTH_CONFIGURED ? 'name@example.org' : 'Enter your username'}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {recoveryMode ? (
            <>
              <div>
                <label className="block text-slate-300 font-bold mb-1">New password</label>
                <input type="password" required minLength={8} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono" />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">Confirm new password</label>
                <input type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Enter the new password again" className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono" />
              </div>
            </>
          ) : !resetMode ? (
            <div>
              <label className="block text-slate-300 font-bold mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input type={showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="Enter password..." value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-9 pr-10 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-2.5 text-slate-400 hover:text-white">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-slate-300 text-xs">Enter your official PLU email above. We will send a secure password-reset link if the account exists.</p>
          )}

          {!recoveryMode && !resetMode && (
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="w-3.5 h-3.5 accent-amber-400 rounded" />
                <span>Keep session authenticated</span>
              </label>
              {SUPABASE_AUTH_CONFIGURED && (
                <button type="button" onClick={() => { setResetMode(true); setResetMessage(''); setErrorMessage(''); }} className="text-amber-400 hover:text-amber-300 underline">
                  Forgot password?
                </button>
              )}
            </div>
          )}

          <button type="submit" disabled={isLoading} className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 text-slate-950 font-black rounded-xl shadow-lg transition flex items-center justify-center gap-2 text-xs sm:text-sm disabled:opacity-50 cursor-pointer mt-2">
            <span>{isLoading ? 'Please wait...' : recoveryMode ? 'Update password' : resetMode ? 'Send reset link' : 'Sign in'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          {(resetMode || recoveryMode) && (
            <button type="button" onClick={() => { setResetMode(false); setRecoveryMode(false); setResetMessage(''); setErrorMessage(''); }} className="w-full text-xs text-slate-400 hover:text-white">
              Back to sign in
            </button>
          )}
        </form>

        {import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE !== 'api' && !SUPABASE_AUTH_CONFIGURED && (
          <div className="pt-3 border-t border-slate-800/80 space-y-2 text-xs">
            <p className="text-[10px] font-bold text-amber-300 uppercase tracking-wider text-center">
              Local development accounts only
            </p>
            <p className="text-[10px] text-slate-400 text-center">
              These shared test credentials are not production authentication.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {[
                ['Administrator', 'administrator'],
                ['Secretary', 'secretary'],
                ['Mobilizer', 'mobilizer'],
                ['District Coordinator', 'district'],
                ['Finance Officer', 'finance'],
                ['Member', 'member'],
                ['National Leadership', 'leadership'],
              ].map(([label, credential]) => (
                <button
                  key={credential}
                  type="button"
                  onClick={() => {
                    setUsername(credential);
                    setPassword(credential);
                    setErrorMessage('');
                  }}
                  className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition space-y-0.5 cursor-pointer"
                >
                  <span className="font-bold text-amber-400 block text-[11px]">{label}</span>
                  <span className="text-[9px] text-slate-400 font-mono block">
                    {credential} / {credential}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Footer Security Stamp */}
        <div className="text-center pt-1 text-[10px] text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
          <span>
            {import.meta.env.DEV
              ? 'Local development authentication'
              : SUPABASE_AUTH_CONFIGURED ? 'Secure sign-in powered by Supabase Auth' : 'Production authentication service unavailable'}
          </span>
        </div>
      </div>
    </div>
  );
};
