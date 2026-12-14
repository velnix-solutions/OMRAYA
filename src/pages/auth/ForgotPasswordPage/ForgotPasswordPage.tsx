import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../../../context/AppContext';
import { BrandLogo } from '../../../components/BrandLogo';
import { FadeIn } from '../../../components/motion/FadeIn';
import { fadeInUpVariants, formErrorVariants } from '../../../animations/variants';

export const ForgotPasswordPage: React.FC = () => {
  const { navigate, showToast } = useApp();
  const prefersReduced = useReducedMotion();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [expiredTokenAlert, setExpiredTokenAlert] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => {
      setCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const submitReset = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid work email address.');
      return;
    }
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!res.ok) throw new Error('Unable to dispatch reset link.');
      setSent(true);
      setCooldown(60);
      showToast('Password reset link sent.', 'success');
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-cloud-white flex flex-col justify-between p-gutter-lg">
      <header className="max-w-md w-full mx-auto flex items-center justify-between py-gutter-sm">
        <button type="button" onClick={() => navigate('landing')}>
          <BrandLogo variant="light" />
        </button>
        <button
          type="button"
          onClick={() => navigate('login')}
          className="font-body text-label-md text-royal-blue hover:underline"
        >
          Back to Sign In
        </button>
      </header>

      <FadeIn
        direction="up"
        distance={12}
        className="max-w-md w-full mx-auto my-auto bg-pure-white border border-border rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-lg"
      >
        <AnimatePresence>
          {expiredTokenAlert && (
            <motion.div
              role="alert"
              variants={prefersReduced ? undefined : formErrorVariants}
              initial={prefersReduced ? { opacity: 1 } : 'hidden'}
              animate={prefersReduced ? { opacity: 1 } : 'visible'}
              exit={prefersReduced ? { opacity: 0 } : 'exit'}
              className="overflow-hidden"
            >
              <div className="p-gutter-md rounded-md border border-error bg-pure-white flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-title-md text-error shrink-0">
                  link_off
                </span>
                <div className="flex flex-col gap-1">
                  <span className="font-body text-label-md text-error">
                    Reset link invalid or expired
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Recovery tokens expire after 15 minutes. Request a fresh reset email below.
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          {sent ? (
            <motion.div
              key="sent"
              variants={prefersReduced ? undefined : fadeInUpVariants}
              initial={prefersReduced ? { opacity: 1 } : 'hidden'}
              animate={prefersReduced ? { opacity: 1 } : 'visible'}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-gutter-md"
            >
              <div className="w-12 h-12 rounded-full bg-cyan-tint text-on-cyan-tint flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-md">mail</span>
              </div>
              <h1 className="font-headline text-headline-md text-midnight">Check your inbox</h1>
              <p className="font-body text-body-md text-slate-gray">
                If an OMRAYA account exists for <strong className="text-midnight">{email}</strong>,
                we sent instructions to reset your password.
              </p>
              <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={() => submitReset()}
                  className="h-11 w-full rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover disabled:opacity-50"
                >
                  {cooldown > 0 ? `Resend available in ${cooldown}s` : 'Resend Reset Link'}
                </button>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="h-10 w-full rounded border border-border text-midnight font-body text-label-md hover:bg-cloud-white"
                >
                  Use a different email
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={submitReset}
              className="flex flex-col gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-md text-midnight">Reset your password</h1>
                <p className="font-body text-body-md text-slate-gray">
                  Enter the work email associated with your OMRAYA brokerage account.
                </p>
              </div>

              <AnimatePresence>
                {errorMsg && (
                  <motion.div
                    variants={prefersReduced ? undefined : formErrorVariants}
                    initial={prefersReduced ? { opacity: 1 } : 'hidden'}
                    animate={prefersReduced ? { opacity: 1 } : 'visible'}
                    exit={prefersReduced ? { opacity: 0 } : 'exit'}
                    className="overflow-hidden"
                  >
                    <div className="p-gutter-sm rounded border border-error text-body-sm text-error">
                      {errorMsg}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-col gap-1">
                <label htmlFor="reset-email" className="font-body text-label-md text-midnight">
                  Work Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@brokerage.ae"
                  className="h-12 px-gutter-md rounded-md border border-border bg-pure-white font-body text-body-md focus:border-royal-blue focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="h-12 w-full rounded bg-royal-blue text-on-royal-blue font-body text-label-lg hover:bg-royal-blue-hover"
              >
                Send Reset Link
              </button>

              <button
                type="button"
                onClick={() => setExpiredTokenAlert((v) => !v)}
                className="font-body text-body-sm text-slate-gray hover:text-midnight underline text-left"
              >
                Simulate expired token alert
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </FadeIn>

      <footer className="max-w-md w-full mx-auto text-center py-gutter-sm font-body text-body-sm text-slate-gray">
        OMRAYA AI Lead Intelligence · Dubai, UAE
      </footer>
    </div>
  );
};
