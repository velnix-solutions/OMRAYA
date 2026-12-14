import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../../../context/AppContext';
import { BrandLogo } from '../../../components/BrandLogo';
import { FadeIn } from '../../../components/motion/FadeIn';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { fadeInUpVariants, formErrorVariants } from '../../../animations/variants';

export const RegisterAgencyPage: React.FC = () => {
  const { navigate, registerAgency, showToast } = useApp();
  const prefersReduced = useReducedMotion();

  const [agencyName, setAgencyName] = useState('');
  const [reraOrn, setReraOrn] = useState('');
  const [city, setCity] = useState('Dubai');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [policyModal, setPolicyModal] = useState<'terms' | 'privacy' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password) && password.length >= 10) score += 1;
    return score;
  }, [password]);

  const strengthLabel =
    strength === 0 ? 'Too short' : strength === 1 ? 'Fair' : strength === 2 ? 'Good' : 'Strong';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!agencyName.trim() || !fullName.trim() || !email.trim()) {
      setErrorMsg('Please fill out all required brokerage and administrator details.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPwd) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please accept the Terms of Service and UAE PDPL Privacy Policy.');
      return;
    }

    setSubmitting(true);
    try {
      const authed = await registerAgency({
        agencyName: agencyName.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        city,
        reraOrn: reraOrn.trim() || 'ORN-PENDING',
      });
      setRegisteredEmail(authed.email);
      showToast('Agency workspace registered successfully!', 'success');
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    try {
      await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registeredEmail }),
      });
      showToast(`Verification email resent to ${registeredEmail}`, 'success');
    } catch {
      showToast('Failed to resend verification email.', 'error');
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-12 bg-pure-white">
      <header className="md:hidden bg-deep-navy text-on-deep-navy px-container-pad py-gutter-md flex items-center justify-between border-b border-navy-border">
        <button type="button" onClick={() => navigate('landing')}>
          <BrandLogo variant="dark" />
        </button>
        <span className="font-mono text-label-sm text-cyan-glow">ONBOARDING</span>
      </header>

      {/* LEFT BRAND PANEL */}
      <aside className="hidden md:flex md:col-span-5 lg:col-span-5 relative bg-deep-navy text-on-deep-navy flex-col justify-between p-gutter-xl lg:p-section-sm overflow-hidden">
        <div className="brand-lighting absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div className="relative z-10">
          <button type="button" onClick={() => navigate('landing')}>
            <BrandLogo variant="dark" />
          </button>
        </div>
        <div className="relative z-10 flex flex-col gap-gutter-lg max-w-md my-gutter-xl">
          <span className="font-mono text-label-sm text-cyan-glow">BROKERAGE WORKSPACE SETUP</span>
          <h1 className="font-headline text-headline-lg text-on-deep-navy text-balance">
            Launch your AI-powered brokerage CRM in minutes.
          </h1>
          <p className="font-body text-body-md text-navy-muted">
            Provision your agency workspace, connect Property Finder & Bayut webhooks, and score inbound buyers automatically.
          </p>
          <div className="p-gutter-md rounded-lg bg-navy-surface border border-navy-border flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-cyan-glow text-title-md">
                verified_user
              </span>
              <span className="font-body text-label-md text-on-deep-navy">
                UAE PDPL & RERA ORN Ready
              </span>
            </div>
            <p className="font-body text-body-sm text-navy-muted">
              14-day full workspace trial with unlimited AI qualification testing.
            </p>
          </div>
        </div>
        <div className="relative z-10 pt-gutter-md border-t border-navy-border flex items-center justify-between">
          <span className="font-body text-body-sm text-navy-muted">OMRAYA Platform</span>
          <span className="font-mono text-label-sm text-navy-muted">DUBAI · UAE</span>
        </div>
      </aside>

      {/* RIGHT REGISTRATION FORM */}
      <main className="md:col-span-7 lg:col-span-7 bg-pure-white flex items-center justify-center p-gutter-lg md:p-gutter-xl">
        <FadeIn direction="up" distance={12} className="w-full max-w-[540px] flex flex-col gap-gutter-lg">
          <AnimatePresence mode="wait" initial={false}>
            {registeredEmail ? (
              <motion.div
                key="registered"
                variants={prefersReduced ? undefined : fadeInUpVariants}
                initial={prefersReduced ? { opacity: 1 } : 'hidden'}
                animate={prefersReduced ? { opacity: 1 } : 'visible'}
                exit={{ opacity: 0 }}
                className="p-gutter-xl rounded-lg border border-border bg-cloud-white flex flex-col items-start gap-gutter-md"
              >
                <div className="w-12 h-12 rounded-full bg-success-tint text-on-success-tint flex items-center justify-center">
                  <span className="material-symbols-outlined text-headline-md">mark_email_read</span>
                </div>
                <span className="font-mono text-label-sm text-royal-blue">
                  WORKSPACE PROVISIONED
                </span>
                <h2 className="font-headline text-headline-md text-midnight">
                  Verify your work email
                </h2>
                <p className="font-body text-body-md text-slate-gray">
                  We dispatched a confirmation link to{' '}
                  <strong className="text-midnight">{registeredEmail}</strong>. Your agency workspace
                  is ready for immediate configuration.
                </p>
                <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm">
                  <button
                    type="button"
                    onClick={() => navigate('dashboard')}
                    className="h-11 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-lg hover:bg-royal-blue-hover"
                  >
                    Enter Agency Workspace
                  </button>
                  <button
                    type="button"
                    onClick={handleResend}
                    className="h-11 px-gutter-md rounded border border-border bg-pure-white text-midnight font-body text-label-md hover:bg-cloud-white"
                  >
                    Resend Verification Email
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-gutter-lg"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-headline-md text-midnight">
                    Register Your Brokerage
                  </h2>
                  <p className="font-body text-body-md text-slate-gray">
                    Create your agency tenant and primary administrator account.
                  </p>
                </div>

                <AnimatePresence>
                  {errorMsg && (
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
                          error
                        </span>
                        <span className="font-body text-body-sm text-error">{errorMsg}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
                {/* Section 1: Agency Info */}
                <div className="flex flex-col gap-gutter-md p-gutter-md rounded-lg bg-cloud-white border border-border">
                  <span className="font-mono text-label-sm text-royal-blue">
                    1. AGENCY INFORMATION
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="sm:col-span-2 flex flex-col gap-1">
                      <label className="font-body text-label-md text-midnight">
                        Brokerage Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={agencyName}
                        onChange={(e) => setAgencyName(e.target.value)}
                        placeholder="e.g. Horizon Palm Realty LLC"
                        className="h-11 px-gutter-md rounded-md bg-pure-white border border-border font-body text-body-md focus:border-royal-blue focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="font-body text-label-md text-midnight">RERA ORN</label>
                      <input
                        type="text"
                        value={reraOrn}
                        onChange={(e) => setReraOrn(e.target.value)}
                        placeholder="e.g. ORN-29418"
                        className="h-11 px-gutter-md rounded-md bg-pure-white border border-border font-mono text-body-sm focus:border-royal-blue focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="font-body text-label-md text-midnight">Emirate / City</label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="h-11 px-gutter-md rounded-md bg-pure-white border border-border font-body text-body-md focus:border-royal-blue focus:outline-none"
                      >
                        <option>Dubai</option>
                        <option>Abu Dhabi</option>
                        <option>Sharjah</option>
                        <option>Ras Al Khaimah</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section 2: Admin Info */}
                <div className="flex flex-col gap-gutter-md p-gutter-md rounded-lg bg-cloud-white border border-border">
                  <span className="font-mono text-label-sm text-royal-blue">
                    2. ADMINISTRATOR ACCOUNT
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="flex flex-col gap-1">
                      <label className="font-body text-label-md text-midnight">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Tariq Al Mansoori"
                        className="h-11 px-gutter-md rounded-md bg-pure-white border border-border font-body text-body-md focus:border-royal-blue focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="font-body text-label-md text-midnight">Work Email *</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="tariq@brokerage.ae"
                        className="h-11 px-gutter-md rounded-md bg-pure-white border border-border font-body text-body-md focus:border-royal-blue focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="font-body text-label-md text-midnight">Password *</label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="h-11 px-gutter-md rounded-md bg-pure-white border border-border font-body text-body-md focus:border-royal-blue focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="font-body text-label-md text-midnight">
                        Confirm Password *
                      </label>
                      <input
                        type="password"
                        required
                        value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                        placeholder="Re-enter password"
                        className="h-11 px-gutter-md rounded-md bg-pure-white border border-border font-body text-body-md focus:border-royal-blue focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 3-Bar Password Strength Meter */}
                  <div className="flex flex-col gap-1">
                    <div className="grid grid-cols-3 gap-gutter-xs">
                      {[1, 2, 3].map((bar) => (
                        <div
                          key={bar}
                          className={`h-1.5 rounded-full transition-colors ${
                            strength >= bar
                              ? strength === 3
                                ? 'bg-success'
                                : strength === 2
                                  ? 'bg-royal-blue'
                                  : 'bg-electric-cyan'
                              : 'bg-border'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-body text-body-sm text-slate-gray">
                      Password strength: <strong className="text-midnight">{strengthLabel}</strong>
                    </span>
                  </div>
                </div>

                <label className="flex items-start gap-gutter-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-border text-royal-blue focus:ring-royal-blue"
                  />
                  <span className="font-body text-body-sm text-slate-gray">
                    I agree to OMRAYA{' '}
                    <button
                      type="button"
                      onClick={() => setPolicyModal('terms')}
                      className="text-royal-blue underline"
                    >
                      Terms of Service
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setPolicyModal('privacy')}
                      className="text-royal-blue underline"
                    >
                      UAE PDPL Privacy Policy
                    </button>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 w-full rounded bg-royal-blue text-on-royal-blue font-body text-label-lg hover:bg-royal-blue-hover disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Provisioning Workspace...' : 'Create Brokerage Account'}
                </button>
              </form>

              <div className="flex items-center justify-between pt-gutter-xs text-body-sm">
                <span className="text-slate-gray">Already registered?</span>
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="font-body text-label-md text-royal-blue hover:underline"
                >
                  Sign In
                </button>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </FadeIn>
      </main>

      <AnimatedModal
        open={Boolean(policyModal)}
        onClose={() => setPolicyModal(null)}
        maxWidthClass="max-w-lg"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Legal Policy"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-title-lg text-midnight">
            {policyModal === 'terms' ? 'OMRAYA Terms of Service' : 'UAE PDPL Privacy Policy'}
          </h3>
          <button
            type="button"
            onClick={() => setPolicyModal(null)}
            className="text-slate-gray hover:text-midnight"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <p className="font-body text-body-md text-slate-gray">
          {policyModal === 'terms'
            ? 'OMRAYA provides SaaS lead qualification and brokerage CRM tooling exclusively for licensed real estate brokerages. All RERA ORN identifiers remain the sole responsibility of the subscribing agency.'
            : 'OMRAYA enforces UAE Federal Decree-Law No. 45 (PDPL) consent workflows, encrypted transit, and explicit buyer opt-in before exporting contact records to third-party CRMs.'}
        </p>
        <button
          type="button"
          onClick={() => setPolicyModal(null)}
          className="self-end h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md"
        >
          Close
        </button>
      </AnimatedModal>
    </div>
  );
};
