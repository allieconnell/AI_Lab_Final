import React, { useState } from 'react';
import {
  Check,
  Cloud,
  ExternalLink,
  LogOut,
  Mail,
  RefreshCw,
  X,
} from 'lucide-react';
import { FIREBASE_PROJECT_ID, useFirebaseAuth } from '../firebase';

export type CloudSyncState = 'idle' | 'loading' | 'saving' | 'saved' | 'error';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  syncState: CloudSyncState;
  lastSavedAt: Date | null;
  syncError: string | null;
  onSaveNow: () => Promise<void>;
}

function getFriendlyAuthError(err: unknown): { message: string; needsEmailProviderSetup?: boolean } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === 'auth/operation-not-allowed') {
    return {
      message:
        'Email/password sign-in needs to be enabled in your Firebase Console first. You can use "Continue with Google" right now, or enable Email/Password below.',
      needsEmailProviderSetup: true,
    };
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return { message: 'That email or password did not match. Please double-check or reset your password.' };
  }
  if (code === 'auth/email-already-in-use') {
    return { message: 'An account with that email already exists. Try signing in instead.' };
  }
  if (code === 'auth/weak-password') {
    return { message: 'Please choose a password with at least 6 characters.' };
  }
  if (code === 'auth/invalid-email') {
    return { message: 'Please enter a valid email address.' };
  }
  if (code === 'auth/popup-closed-by-user') {
    return { message: 'Sign-in window was closed before finishing. Try again whenever you are ready.' };
  }
  if (code === 'auth/too-many-requests') {
    return { message: 'Too many attempts right now. Please wait a minute and try again.' };
  }
  return {
    message:
      err instanceof Error && err.message
        ? err.message
        : 'Could not complete sign-in right now. Please try again.',
  };
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  syncState,
  lastSavedAt,
  syncError,
  onSaveNow,
}) => {
  const {
    user,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    refreshUserStatus,
    sendResetEmail,
    signOutUser,
  } = useFirebaseAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showProviderHelp, setShowProviderHelp] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const providersConsoleUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setShowProviderHelp(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const signedIn = await signInWithEmail(trimmedEmail, password);
        if (signedIn.emailVerified) {
          onClose();
        } else {
          setInfoMsg('Signed in! Please verify your email link to enable cloud progress sync.');
        }
      } else {
        await signUpWithEmail(trimmedEmail, password);
        setInfoMsg(
          'Account created! We sent a verification link to your email—click it, then tap "I\'ve Verified" below to sync your progress.'
        );
      }
      setPassword('');
    } catch (err) {
      const parsed = getFriendlyAuthError(err);
      setErrorMsg(parsed.message);
      setShowProviderHelp(Boolean(parsed.needsEmailProviderSetup));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setShowProviderHelp(false);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      const parsed = getFriendlyAuthError(err);
      setErrorMsg(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Enter your email address above first, then click Forgot password.');
      return;
    }
    setSubmitting(true);
    try {
      await sendResetEmail(trimmedEmail);
      setInfoMsg('Password reset link sent! Check your inbox.');
    } catch (err) {
      const parsed = getFriendlyAuthError(err);
      setErrorMsg(parsed.message);
      setShowProviderHelp(Boolean(parsed.needsEmailProviderSetup));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await resendVerificationEmail();
      setInfoMsg('Verification email resent! Please check your inbox and spam folder.');
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerified = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const isNowVerified = await refreshUserStatus();
      if (isNowVerified) {
        setInfoMsg('Email verified! Syncing your homebuying progress now.');
      } else {
        setErrorMsg('Still waiting for email verification. Click the link in your inbox, then try again.');
      }
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await signOutUser();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1633]/55 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFFFFF] border border-[#CFC9DB] rounded-2xl p-6 sm:p-7 shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-[#3A2B6D]">
              {user ? 'Your Saved Progress' : 'Save Your Progress'}
            </h2>
            <p className="mt-1 text-sm text-[#3E3757]">
              {user
                ? 'Your survey answers, liked homes, and adventure steps stay tied to your email.'
                : 'Sign in with your email to pick up your homebuying adventure from any device.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login window"
            className="p-2 rounded-full text-[#3E3757] hover:bg-[#FBF8F4] hover:text-[#3A2B6D] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#CE4C6D]/12 border border-[#CE4C6D]/40 text-sm font-medium text-[#9F2D4B]">
            <p>{errorMsg}</p>
            {showProviderHelp && (
              <a
                href={providersConsoleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-bold text-[#3A2B6D] underline underline-offset-4 hover:text-[#CE4C6D]"
              >
                Open Firebase Authentication Providers
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        )}

        {infoMsg && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#269789]/12 border border-[#269789]/40 text-sm font-medium text-[#155E56]">
            {infoMsg}
          </div>
        )}

        {user ? (
          <div className="mt-5 space-y-4">
            <div className="p-4 rounded-xl bg-[#FBF8F4] border border-[#E0DAE8]">
              <div className="flex items-center gap-2.5 text-sm font-bold text-[#3A2B6D]">
                <Mail className="w-4 h-4 text-[#CE4C6D] shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="mt-2 text-sm text-[#3E3757]">
                {!user.emailVerified ? (
                  <span className="font-semibold text-[#9F2D4B]">
                    Email verification needed before cloud sync starts
                  </span>
                ) : syncState === 'saving' || syncState === 'loading' ? (
                  <span className="font-semibold text-[#217D8E]">Syncing with your account...</span>
                ) : syncState === 'error' ? (
                  <span className="font-semibold text-[#9F2D4B]">
                    {syncError || 'Could not sync right now.'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#196F65]">
                    <Check className="w-4 h-4" />
                    {lastSavedAt
                      ? `Saved at ${lastSavedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
                      : 'Cloud sync active'}
                  </span>
                )}
              </div>
            </div>

            {!user.emailVerified && (
              <div className="p-4 rounded-xl bg-[#EEBC8E]/25 border border-[#D8B692] space-y-3">
                <p className="text-sm text-[#1B1633] leading-relaxed">
                  Check your inbox for a quick verification email. Your progress is safely stored on this browser in the meantime.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCheckVerified}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#269789] text-white text-sm font-bold hover:bg-[#196F65] transition-colors disabled:opacity-60"
                  >
                    <RefreshCw className="w-4 h-4" />
                    I&apos;ve Verified
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleResendVerification}
                    className="px-4 py-2 rounded-xl border border-[#3A2B6D]/35 bg-[#FFFFFF] text-sm font-semibold text-[#3A2B6D] hover:border-[#3A2B6D] transition-colors disabled:opacity-60"
                  >
                    Resend Link
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              {user.emailVerified && (
                <button
                  type="button"
                  disabled={submitting || syncState === 'saving'}
                  onClick={() => void onSaveNow()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#3A2B6D] text-white text-sm font-bold hover:bg-[#2A1E52] transition-colors disabled:opacity-60"
                >
                  <Cloud className="w-4 h-4" />
                  Save Progress Now
                </button>
              )}
              <button
                type="button"
                disabled={submitting}
                onClick={handleSignOut}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#CFC9DB] bg-[#FBF8F4] text-sm font-semibold text-[#3A2B6D] hover:border-[#CE4C6D] hover:text-[#B03656] transition-colors disabled:opacity-60"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            {/* Sign In / Create Account toggle */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#FBF8F4] border border-[#E0DAE8]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`py-2 rounded-lg text-sm font-bold transition-colors ${
                  mode === 'signin'
                    ? 'bg-[#3A2B6D] text-white'
                    : 'text-[#3E3757] hover:text-[#3A2B6D]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`py-2 rounded-lg text-sm font-bold transition-colors ${
                  mode === 'signup'
                    ? 'bg-[#3A2B6D] text-white'
                    : 'text-[#3E3757] hover:text-[#3A2B6D]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="auth-email" className="block text-sm font-bold text-[#3A2B6D] mb-1">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#CFC9DB] bg-[#FFFFFF] text-base text-[#1B1633] placeholder:text-[#5B5473] focus:outline-none focus:border-[#3A2B6D]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="auth-password" className="text-sm font-bold text-[#3A2B6D]">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      disabled={submitting}
                      className="text-sm font-semibold text-[#B03656] hover:text-[#3A2B6D]"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signin' ? 'Enter your password' : 'At least 6 characters'}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#CFC9DB] bg-[#FFFFFF] text-base text-[#1B1633] placeholder:text-[#5B5473] focus:outline-none focus:border-[#3A2B6D]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#CE4C6D] text-white text-base font-bold hover:bg-[#B03656] transition-colors disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'signin'
                    ? 'Sign In with Email'
                    : 'Create Account with Email'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="flex-1 h-px bg-[#E0DAE8]" />
              <span className="text-sm font-semibold text-[#5B5473]">or</span>
              <div className="flex-1 h-px bg-[#E0DAE8]" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 rounded-xl border-2 border-[#3A2B6D]/30 bg-[#FBF8F4] text-[#3A2B6D] text-base font-bold hover:border-[#3A2B6D] hover:bg-[#EEBC8E]/25 transition-colors disabled:opacity-60 flex items-center justify-center gap-2.5"
            >
              <Mail className="w-4 h-4 text-[#217D8E]" />
              Continue with Google Email
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
