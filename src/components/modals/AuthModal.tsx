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
