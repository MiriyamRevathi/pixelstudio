import React, { useState } from 'react';
import { ArrowRight, Lock, Sparkles, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';

export const AuthModal: React.FC = () => {
  const open = useStudioStore((s) => s.authModalOpen);
  const authPromptReason = useStudioStore((s) => s.authPromptReason);

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Graphic Designer');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const close = () => {
    setError(null);
    useStudioStore.getState().closeAuthModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await useStudioStore.getState().signUp({ name, email, password, role });
      } else {
        await useStudioStore.getState().signIn({ email, password });
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await useStudioStore.getState().signInAsDemo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1E1533]/55 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#E8DDF5] bg-white shadow-2xl">
        {/* Vibrant Top Ribbon */}
        <div className="h-2 w-full bg-gradient-to-r from-[#7C3AED] via-[#E11D74] to-[#FF5E3A]" />

        <button
          type="button"
          onClick={close}
          aria-label="Close login modal"
          className="absolute right-4 top-5 rounded-lg p-1.5 text-[#81798F] hover:bg-[#F5F0FF] hover:text-[#1E1533]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6 sm:p-7">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] via-[#E11D74] to-[#FF5E3A] text-white shadow-sm">
              <Lock className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#1E1533]">
                {mode === 'login' ? 'Sign in to PixelStudio' : 'Create your Studio Account'}
              </h2>
              <p className="text-xs text-[#6F6386]">
                {authPromptReason || 'Log in to enter the creative workspace, remix posts, and save artwork.'}
              </p>
            </div>
          </div>

          {/* Mode Switch Tabs */}
          <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-[#F5F0FF] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#7C3AED] shadow-xs'
                  : 'text-[#6F6386] hover:text-[#1E1533]'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-white text-[#E11D74] shadow-xs'
                  : 'text-[#6F6386] hover:text-[#1E1533]'
              }`}
            >
              Sign Up Free
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[#FBCFE8] bg-[#FFF1F6] px-3 py-2 text-xs font-medium text-[#BE123C]"
            >
              {error}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5 text-xs">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="mb-1 block font-semibold text-[#3D3354]">Full Name</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Maya Lin"
                    className="w-full rounded-lg border border-[#E5DAF3] bg-[#FCF9FF] px-3 py-2 text-xs text-[#1E1533] focus:border-[#7C3AED] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#3D3354]">Creative Discipline</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-lg border border-[#E5DAF3] bg-[#FCF9FF] px-3 py-2 text-xs text-[#1E1533]"
                  >
                    <option value="Graphic Designer">Graphic Designer</option>
                    <option value="Digital Illustrator">Digital Illustrator</option>
                    <option value="Brand & Type Designer">Brand & Type Designer</option>
                    <option value="Content Creator">Content Creator</option>
                    <option value="Hobby Artist">Hobby Artist</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block font-semibold text-[#3D3354]">Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.art"
                className="w-full rounded-lg border border-[#E5DAF3] bg-[#FCF9FF] px-3 py-2 text-xs text-[#1E1533] focus:border-[#7C3AED] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#3D3354]">Password</label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-[#E5DAF3] bg-[#FCF9FF] px-3 py-2 text-xs text-[#1E1533] focus:border-[#7C3AED] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#E11D74] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity disabled:opacity-50"
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Log In & Enter Studio'
                    : 'Create Account & Enter Studio'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#EAE2F5]" />
            <span className="text-[11px] text-[#81798F]">or try immediately</span>
            <div className="h-px flex-1 bg-[#EAE2F5]" />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleDemoLogin()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E5DAF3] bg-[#FAF6FF] px-4 py-2.5 text-xs font-semibold text-[#7C3AED] hover:bg-[#F3EAFF] transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FF5E3A]" />
            Continue as Demo Creator (Maya Lin)
          </button>

          <p className="mt-3 text-center text-[11px] text-[#81798F]">
            Accounts and artwork are stored privately in your local browser storage.
          </p>
        </div>
      </div>
    </div>
  );
};
