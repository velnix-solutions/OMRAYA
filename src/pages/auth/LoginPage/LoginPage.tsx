import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../../../context/AppContext';
import { BrandLogo } from '../../../components/BrandLogo';
import { FadeIn } from '../../../components/motion/FadeIn';
import { formErrorVariants } from '../../../animations/variants';

export const LoginPage: React.FC = () => {
  const { navigate, loginWithCredentials, enterDemoWorkspace, showToast } = useApp();
  const prefersReduced = useReducedMotion();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your work email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const authed = await loginWithCredentials(email.trim(), password);
      showToast(`Signed in as ${authed.name}`, 'success');
      if (authed.role === 'PLATFORM_ADMIN') {
        navigate('platform-dashboard');
      } else {
        navigate('dashboard');
      }
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAccess = async (
    role: 'AGENCY_ADMIN' | 'SALES_MANAGER' | 'REAL_ESTATE_AGENT' | 'PLATFORM_ADMIN',
  ) => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      await enterDemoWorkspace(
        role,
        role === 'PLATFORM_ADMIN' ? 'platform-dashboard' : 'dashboard',
      );
      showToast('Signed into live OMRAYA demo workspace.', 'success');
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-12 bg-pure-white">
      {/* MOBILE HEADER */}
      <header className="md:hidden bg-deep-navy text-on-deep-navy px-container-pad py-gutter-md flex items-center justify-between border-b border-navy-border">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan rounded"
        >
          <BrandLogo variant="dark" />
        </button>
        <span className="font-mono text-label-sm text-cyan-glow">AI LEAD INTELLIGENCE</span>
      </header>

      {/* LEFT PANEL — BRAND EXPERIENCE */}
      <aside className="hidden md:flex md:col-span-5 lg:col-span-6 relative bg-deep-navy text-on-deep-navy flex-col justify-between p-gutter-xl lg:p-section-sm overflow-hidden">
        <div className="brand-lighting absolute inset-0 pointer-events-none" aria-hidden="true" />

        <div className="relative z-10">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan rounded"
          >
            <BrandLogo variant="dark" />
          </button>
        </div>

        <div className="relative z-10 flex flex-col gap-gutter-xl max-w-lg my-gutter-xl">
          <div className="flex flex-col gap-gutter-md">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-deep-navy text-balance">
              Welcome to Smarter Lead Management.
            </h1>
            <p className="font-body text-body-lg text-navy-muted text-pretty">
              Capture, qualify, and manage real estate inquiries in one intelligent workspace.
            </p>
          </div>

          <div className="hidden lg:flex flex-col gap-gutter-md p-gutter-lg rounded-lg bg-navy-surface border border-navy-border shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-2 h-2 rounded-full bg-electric-cyan" aria-hidden="true" />
                <span className="font-mono text-label-sm text-cyan-glow">
                  LIVE QUALIFICATION ENGINE
                </span>
              </div>
              <span className="font-mono text-label-sm text-navy-muted">RERA READY</span>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm">
              <div className="p-gutter-sm rounded bg-deep-navy border border-navy-border flex flex-col gap-gutter-xs">
                <span className="font-body text-body-sm text-navy-muted">Inbound</span>
                <span className="font-body text-label-md text-on-deep-navy">Property Finder</span>
              </div>
              <div className="p-gutter-sm rounded bg-deep-navy border border-navy-border flex flex-col gap-gutter-xs">
                <span className="font-body text-body-sm text-navy-muted">AI Score</span>
                <span className="font-mono text-mono-md text-cyan-glow tabular-nums">
                  94 / Cash
                </span>
              </div>
              <div className="p-gutter-sm rounded bg-deep-navy border border-navy-border flex flex-col gap-gutter-xs">
                <span className="font-body text-body-sm text-navy-muted">Routed To</span>
                <span className="font-body text-label-md text-on-deep-navy">Palm Advisor</span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between pt-gutter-md border-t border-navy-border">
          <span className="font-body text-body-sm text-navy-muted">
            AI Lead Intelligence for Real Estate Teams.
          </span>
          <span className="font-mono text-label-sm text-navy-muted">DUBAI · UAE</span>
        </div>
      </aside>

      {/* RIGHT PANEL — LOGIN FORM */}
      <main className="md:col-span-7 lg:col-span-6 bg-pure-white flex items-center justify-center p-gutter-lg md:p-gutter-xl">
        <FadeIn direction="up" distance={12} className="w-full max-w-[420px] flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-midnight">Welcome Back</h2>
            <p className="font-body text-body-md text-slate-gray">
              Sign in to access your OMRAYA workspace.
            </p>
          </div>

          <AnimatePresence>
            {errorMsg && (
              <motion.div
                role="alert"
                variants={prefersReduced ? undefined : formErrorVariants}
                initial={prefersReduced ? { opacity: 1 } : 'hidden'}
                animate={
                  prefersReduced
                    ? { opacity: 1 }
                    : { opacity: 1, y: 0, height: 'auto', x: [0, -4, 4, -2, 0] }
                }
                exit={prefersReduced ? { opacity: 0 } : 'exit'}
                className="overflow-hidden"
              >
                <div className="p-gutter-md rounded-md border border-error bg-pure-white flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-md text-error shrink-0 mt-0.5">
                    error
                  </span>
                  <span className="font-body text-body-sm text-error">{errorMsg}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="email" className="font-body text-label-md text-midnight">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                placeholder="Enter your work email"
                className="h-12 w-full px-gutter-md rounded-md bg-pure-white border border-border font-body text-body-md text-midnight placeholder:text-slate-gray focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-colors"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="font-body text-label-md text-midnight">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => navigate('forgot-password')}
                  className="font-body text-label-sm text-royal-blue hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  className="h-12 w-full pl-gutter-md pr-12 rounded-md bg-pure-white border border-border font-body text-body-md text-midnight placeholder:text-slate-gray focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-gray hover:text-deep-navy"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={showPwd ? 'off' : 'on'}
                      initial={prefersReduced ? false : { opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={prefersReduced ? undefined : { opacity: 0, scale: 0.8 }}
                      transition={{ duration: 0.12 }}
                      className="material-symbols-outlined text-title-md block"
                    >
                      {showPwd ? 'visibility_off' : 'visibility'}
                    </motion.span>
                  </AnimatePresence>
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-border text-royal-blue focus:ring-royal-blue"
              />
              <span className="font-body text-body-sm text-slate-gray">
                Keep me signed in on this workstation
              </span>
            </label>

            <motion.button
              type="submit"
              disabled={submitting}
              whileHover={prefersReduced || submitting ? undefined : { y: -1 }}
              whileTap={prefersReduced || submitting ? undefined : { scale: 0.985 }}
              className="h-12 w-full rounded bg-royal-blue text-on-royal-blue font-body text-label-lg hover:bg-royal-blue-hover disabled:opacity-60 transition-colors flex items-center justify-center gap-gutter-sm"
            >
              <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
              <span
                className={`material-symbols-outlined text-title-md ${submitting && !prefersReduced ? 'animate-spin' : ''}`}
              >
                {submitting ? 'progress_activity' : 'arrow_forward'}
              </span>
            </motion.button>
          </form>

          {/* Instant Role Workspace Preview */}
          <div className="pt-gutter-md border-t border-border flex flex-col gap-gutter-sm">
            <span className="font-mono text-label-sm text-slate-gray">
              QUICK WORKSPACE ACCESS (DEMO ENVIRONMENTS)
            </span>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoAccess('AGENCY_ADMIN')}
                className="h-10 px-gutter-sm rounded border border-border bg-cloud-white hover:border-royal-blue font-body text-label-md text-deep-navy transition-colors"
              >
                Agency Admin
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoAccess('SALES_MANAGER')}
                className="h-10 px-gutter-sm rounded border border-border bg-cloud-white hover:border-royal-blue font-body text-label-md text-deep-navy transition-colors"
              >
                Sales Manager
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoAccess('REAL_ESTATE_AGENT')}
                className="h-10 px-gutter-sm rounded border border-border bg-cloud-white hover:border-royal-blue font-body text-label-md text-deep-navy transition-colors"
              >
                Real Estate Agent
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoAccess('PLATFORM_ADMIN')}
                className="h-10 px-gutter-sm rounded border border-border bg-deep-navy text-on-deep-navy hover:bg-navy-surface font-body text-label-md transition-colors"
              >
                Platform Admin
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-gutter-sm text-body-sm">
            <span className="text-slate-gray">New brokerage on OMRAYA?</span>
            <button
              type="button"
              onClick={() => navigate('register')}
              className="font-body text-label-md text-royal-blue hover:underline"
            >
              Register Agency
            </button>
          </div>
        </FadeIn>
      </main>
    </div>
  );
};
