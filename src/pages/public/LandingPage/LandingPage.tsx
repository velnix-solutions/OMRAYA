import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BrandLogo } from '../../../components/BrandLogo';
import { useApp } from '../../../context/AppContext';
import { FadeIn } from '../../../components/motion/FadeIn';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { collapseVariants, fadeInUpVariants } from '../../../animations/variants';
import { MOTION_DURATIONS, MOTION_EASINGS } from '../../../animations/motion-config';

export const LandingPage: React.FC = () => {
  const { navigate, enterDemoWorkspace, showToast } = useApp();
  const prefersReduced = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'pipeline' | 'dossier' | 'analytics'>('pipeline');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoSubmitting, setDemoSubmitting] = useState(false);
  const [demoSuccess, setDemoSuccess] = useState('');
  const [demoForm, setDemoForm] = useState({
    fullName: '',
    email: '',
    agencyName: '',
    teamSize: '15-50 Advisors',
  });

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleBookDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setDemoSubmitting(true);
    try {
      const res = await fetch('/api/demo-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(demoForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Failed to book demo');
      setDemoSuccess((data as { message: string }).message);
      showToast('Demo request submitted!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setDemoSubmitting(false);
    }
  };

  return (
    <div id="top" className="min-h-screen bg-pure-white text-midnight font-body">
      {/* 1. NAVIGATION */}
      <header className="sticky top-0 z-50 w-full bg-pure-white border-b border-border">
        <div className="max-w-[1200px] mx-auto px-container-pad h-16 md:h-20 flex items-center justify-between gap-gutter-lg">
          <button
            type="button"
            onClick={() => scrollToSection('top')}
            className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-blue rounded"
          >
            <BrandLogo variant="light" />
          </button>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-gutter-xl">
            {[
              ['solution', 'Solution'],
              ['features', 'Features'],
              ['product-showcase', 'Product'],
              ['how-it-works', 'How It Works'],
              ['faq', 'FAQ'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollToSection(id)}
                className="font-body text-label-md text-slate-gray hover:text-deep-navy transition-colors"
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="hidden sm:inline-flex items-center justify-center h-11 px-gutter-md rounded border border-border bg-pure-white text-deep-navy font-body text-label-md hover:bg-cloud-white transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setDemoSuccess('');
                setDemoModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center justify-center gap-gutter-sm h-11 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-lg hover:bg-royal-blue-hover transition-colors"
            >
              <span>Book a Demo</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded bg-pure-white text-deep-navy border border-border hover:bg-cloud-white"
            >
              <span className="material-symbols-outlined text-title-lg">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              variants={prefersReduced ? undefined : collapseVariants}
              initial={prefersReduced ? { opacity: 1 } : 'hidden'}
              animate={prefersReduced ? { opacity: 1 } : 'visible'}
              exit={prefersReduced ? { opacity: 0 } : 'exit'}
              className="lg:hidden overflow-hidden border-t border-border bg-pure-white px-container-pad"
            >
              <div className="py-gutter-lg flex flex-col gap-gutter-md">
                {[
                  ['solution', 'Solution'],
                  ['features', 'Features'],
                  ['product-showcase', 'Product'],
                  ['how-it-works', 'How It Works'],
                  ['faq', 'FAQ'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => scrollToSection(id)}
                    className="text-left font-body text-title-md text-midnight py-gutter-xs"
                  >
                    {label}
                  </button>
                ))}
                <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm">
                  <button
                    type="button"
                    onClick={() => navigate('login')}
                    className="h-11 rounded border border-border text-deep-navy font-body text-label-md"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setDemoModalOpen(true);
                    }}
                    className="h-11 rounded bg-royal-blue text-on-royal-blue font-body text-label-md"
                  >
                    Book a Demo
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* 2. HERO AND PRODUCT PREVIEW */}
        <section className="relative bg-deep-navy text-on-deep-navy overflow-hidden">
          <motion.div
            className="hero-lighting absolute inset-0 pointer-events-none"
            aria-hidden="true"
            animate={
              prefersReduced
                ? undefined
                : { opacity: [0.85, 1, 0.85] }
            }
            transition={
              prefersReduced
                ? undefined
                : { duration: 7, repeat: Infinity, ease: 'easeInOut' }
            }
          />
          <div className="relative max-w-[1200px] mx-auto px-container-pad py-section-sm md:py-section-lg lg:py-section-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              <StaggerContainer className="lg:col-span-6 flex flex-col gap-gutter-lg">
                <StaggerItem>
                  <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-gutter-xs rounded-full bg-navy-surface border border-navy-border">
                    <span className="w-2 h-2 rounded-full bg-electric-cyan" aria-hidden="true" />
                    <span className="font-body text-label-md text-cyan-glow">
                      AI Lead Intelligence for Dubai Real Estate
                    </span>
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <h1 className="font-headline text-display-xl-mobile md:text-display-xl text-on-deep-navy text-balance">
                    Qualify every property inquiry in seconds, not hours.
                  </h1>
                </StaggerItem>

                <StaggerItem>
                  <p className="font-body text-body-lg text-navy-muted max-w-prose text-pretty">
                    OMRAYA captures, qualifies, and scores buyer leads from Property Finder, Bayut,
                    and WhatsApp—routing cash-ready clients straight to your top Dubai advisors.
                  </p>
                </StaggerItem>

                <StaggerItem>
                  <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                    <motion.button
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -1 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                      onClick={() => void enterDemoWorkspace('AGENCY_ADMIN', 'dashboard')}
                      className="inline-flex items-center justify-center gap-gutter-sm h-12 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-lg hover:bg-royal-blue-hover transition-colors shadow-sm"
                    >
                      <span>Launch Live Workspace</span>
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        arrow_forward
                      </span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -1 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                      onClick={() => {
                        setDemoSuccess('');
                        setDemoModalOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-gutter-sm h-12 px-gutter-lg rounded bg-navy-surface text-on-navy-surface border border-navy-border font-body text-label-lg hover:bg-deep-navy transition-colors"
                    >
                      <span>Book a Demo</span>
                    </motion.button>
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <div className="grid grid-cols-3 gap-gutter-md pt-gutter-lg border-t border-navy-border">
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-headline text-headline-md text-on-deep-navy tabular-nums">
                        11s
                      </span>
                      <span className="font-body text-body-sm text-navy-muted">Avg. AI response</span>
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-headline text-headline-md text-cyan-glow tabular-nums">
                        3.4x
                      </span>
                      <span className="font-body text-body-sm text-navy-muted">
                        Viewing conversion
                      </span>
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-headline text-headline-md text-on-deep-navy tabular-nums">
                        24/7
                      </span>
                      <span className="font-body text-body-sm text-navy-muted">
                        EN &amp; AR coverage
                      </span>
                    </div>
                  </div>
                </StaggerItem>
              </StaggerContainer>

              {/* Hero Product Mockup */}
              <FadeIn direction="up" delay={0.14} distance={18} className="lg:col-span-6">
                <div className="bg-pure-white text-midnight rounded-lg border border-navy-border shadow-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-gutter-md py-gutter-sm bg-cloud-white border-b border-border">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="w-2.5 h-2.5 rounded-full bg-electric-cyan" />
                      <span className="font-body text-label-md text-deep-navy">
                        OMRAYA Lead Queue — Dubai Marina &amp; Palm
                      </span>
                    </div>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                      LIVE AI
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-gutter-sm p-gutter-md bg-pure-white border-b border-border">
                    <div className="p-gutter-sm rounded bg-cloud-white border border-border">
                      <div className="font-body text-body-sm text-slate-gray">Qualified Today</div>
                      <div className="font-headline text-title-lg text-midnight tabular-nums">48</div>
                    </div>
                    <div className="p-gutter-sm rounded bg-cloud-white border border-border">
                      <div className="font-body text-body-sm text-slate-gray">Cash Buyers</div>
                      <div className="font-headline text-title-lg text-royal-blue tabular-nums">
                        31
                      </div>
                    </div>
                    <div className="p-gutter-sm rounded bg-cloud-white border border-border">
                      <div className="font-body text-body-sm text-slate-gray">Est. Pipeline</div>
                      <div className="font-headline text-title-lg text-midnight tabular-nums">
                        AED 184M
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-border">
                    <div className="p-gutter-md flex items-center justify-between gap-gutter-sm bg-blue-tint">
                      <div className="flex flex-col gap-gutter-xs">
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-body text-title-md text-on-blue-tint">
                            Tariq Al Mansoori
                          </span>
                          <span className="px-gutter-sm py-gutter-xs rounded-full bg-pure-white text-royal-blue font-mono text-label-sm">
                            WHATSAPP
                          </span>
                        </div>
                        <span className="font-body text-body-sm text-on-blue-tint">
                          Palm Jumeirah · 4BR Villa · Cash Ready
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-mono-md text-on-blue-tint tabular-nums">
                          AED 14.5M
                        </div>
                        <span className="inline-block px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm tabular-nums">
                          SCORE 94
                        </span>
                      </div>
                    </div>

                    <div className="p-gutter-md flex items-center justify-between gap-gutter-sm bg-pure-white">
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-body text-title-md text-midnight">Elena Petrova</span>
                        <span className="font-body text-body-sm text-slate-gray">
                          Dubai Hills Estate · Off-Plan · Viewing Thu
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-mono-md text-midnight tabular-nums">
                          AED 6.2M
                        </div>
                        <span className="inline-block px-gutter-sm py-gutter-xs rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm tabular-nums">
                          SCORE 89
                        </span>
                      </div>
                    </div>

                    <div className="p-gutter-md flex items-center justify-between gap-gutter-sm bg-pure-white">
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-body text-title-md text-midnight">Vikram Mehta</span>
                        <span className="font-body text-body-sm text-slate-gray">
                          Downtown Dubai · 2BR Investment · Pre-approved
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-mono-md text-midnight tabular-nums">
                          AED 3.8M
                        </div>
                        <span className="inline-block px-gutter-sm py-gutter-xs rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm tabular-nums">
                          SCORE 82
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-gutter-md py-gutter-sm bg-cloud-white border-t border-border flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="material-symbols-outlined text-title-md text-royal-blue">
                        auto_awesome
                      </span>
                      <span className="font-body text-body-sm text-midnight">
                        Auto-routed to Layla Al Mansoori (Senior Palm Advisor)
                      </span>
                    </div>
                    <span className="font-mono text-label-sm text-slate-gray tabular-nums">
                      9s ago
                    </span>
                  </div>
                </div>
              </FadeIn>
            </div>
          </div>
        </section>

        {/* 3. PORTAL INTEGRATIONS STRIP */}
        <section className="bg-pure-white border-b border-border py-section-sm">
          <div className="max-w-[1200px] mx-auto px-container-pad flex flex-col gap-gutter-lg">
            <FadeIn inView className="flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
              <p className="font-body text-label-lg text-deep-navy">
                Built to connect seamlessly with Dubai&apos;s leading property portals and brokerage
                CRMs
              </p>
              <span className="font-body text-body-sm text-slate-gray">
                Zero manual CSV exports · Instant webhook sync
              </span>
            </FadeIn>
            <StaggerContainer inView fast className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
              {[
                'Property Finder',
                'Bayut',
                'Dubizzle',
                'WhatsApp API',
                'HubSpot',
                'Salesforce',
              ].map((portal) => (
                <StaggerItem key={portal}>
                  <div className="flex items-center justify-center h-12 px-gutter-md rounded bg-cloud-white border border-border hover:border-royal-blue/50 transition-colors">
                    <span className="font-headline text-label-md text-deep-navy">{portal}</span>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* 4. BUSINESS PROBLEMS */}
        <section className="bg-cloud-white py-section-md lg:py-section-lg">
          <div className="max-w-[1200px] mx-auto px-container-pad flex flex-col gap-gutter-xl">
            <FadeIn inView className="max-w-2xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight text-balance">
                Why Dubai brokerages lose high-intent buyers before the first call
              </h2>
              <p className="font-body text-body-lg text-slate-gray text-pretty">
                High portal spend only pays off when every inquiry is answered immediately and
                routed with accurate buyer context.
              </p>
            </FadeIn>

            <StaggerContainer inView className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
              {[
                {
                  icon: 'schedule',
                  title: 'Slow Portal Follow-Up',
                  body: 'Buyers browsing Bayut or Property Finder message three agencies at once. A 20-minute delay means a competitor books the viewing first.',
                },
                {
                  icon: 'filter_alt_off',
                  title: 'Unqualified Inquiry Noise',
                  body: 'Senior advisors waste hours chasing low-intent clicks instead of closing AED 5M+ cash buyers and off-plan portfolio investors.',
                },
                {
                  icon: 'chat_error',
                  title: 'Fragmented WhatsApp Threads',
                  body: 'Critical details—financing status, Golden Visa goals, and handover timelines—stay trapped on personal phones instead of your CRM.',
                },
                {
                  icon: 'visibility_off',
                  title: 'Zero Attribution Visibility',
                  body: 'Managing directors lack real-time insight into which portals, Meta campaigns, or community listings produce qualified viewings.',
                },
              ].map((card) => (
                <StaggerItem key={card.title}>
                  <article className="flex items-start gap-gutter-md p-gutter-lg bg-pure-white border border-border rounded-lg h-full hover:border-royal-blue/40 hover:shadow-sm transition-all">
                    <div className="inline-flex items-center justify-center w-11 h-11 rounded bg-blue-tint text-royal-blue shrink-0">
                      <span className="material-symbols-outlined text-title-lg">{card.icon}</span>
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <h3 className="font-headline text-title-lg text-midnight">{card.title}</h3>
                      <p className="font-body text-body-md text-slate-gray">{card.body}</p>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* 5. OMRAYA SOLUTION */}
        <section id="solution" className="bg-pure-white py-section-md lg:py-section-lg">
          <div className="max-w-[1200px] mx-auto px-container-pad">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              <FadeIn inView className="lg:col-span-5 flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight text-balance">
                  An intelligent qualification layer between your portals and advisors
                </h2>
                <p className="font-body text-body-lg text-slate-gray text-pretty">
                  OMRAYA engages every inbound lead within seconds on WhatsApp and web chat,
                  verifies real buying readiness, and delivers a scored dossier directly into your
                  CRM.
                </p>
                <ul className="flex flex-col gap-gutter-sm pt-gutter-xs">
                  {[
                    'Verifies AED budget, cash vs. mortgage, and target community',
                    'Scores buyer intent from 0–100 with transparent reasoning',
                    'Routes warm buyers to the right language & area specialist',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-gutter-sm">
                      <span className="material-symbols-outlined text-title-md text-royal-blue">
                        check_circle
                      </span>
                      <span className="font-body text-body-md text-midnight">{item}</span>
                    </li>
                  ))}
                </ul>
              </FadeIn>

              <FadeIn inView delay={0.1} className="lg:col-span-7">
                <div className="bg-cloud-white border border-border rounded-lg p-gutter-lg md:p-gutter-xl grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
                  <div className="bg-pure-white border border-border rounded-md p-gutter-md flex flex-col gap-gutter-sm">
                    <span className="font-mono text-label-sm text-slate-gray">1. CAPTURE</span>
                    <div className="font-headline text-title-md text-midnight">
                      All Inbound Channels
                    </div>
                    <div className="flex flex-wrap gap-gutter-xs pt-gutter-xs">
                      {['Bayut', 'Property Finder', 'WhatsApp'].map((ch) => (
                        <span
                          key={ch}
                          className="px-gutter-sm py-gutter-xs rounded bg-cloud-white border border-border font-body text-body-sm text-midnight"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-deep-navy text-on-deep-navy border border-navy-border rounded-md p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-label-sm text-cyan-glow">2. OMRAYA AI</span>
                      <span className="w-2 h-2 rounded-full bg-electric-cyan" />
                    </div>
                    <div className="font-headline text-title-md text-on-deep-navy">
                      Instant Qualification
                    </div>
                    <p className="font-body text-body-sm text-navy-muted">
                      Natural EN/AR dialogue extracts budget, unit type, and viewing window in 11s.
                    </p>
                  </div>

                  <div className="bg-pure-white border border-border rounded-md p-gutter-md flex flex-col gap-gutter-sm">
                    <span className="font-mono text-label-sm text-royal-blue">
                      3. ROUTE &amp; SYNC
                    </span>
                    <div className="font-headline text-title-md text-midnight">
                      Advisor &amp; CRM
                    </div>
                    <p className="font-body text-body-sm text-slate-gray">
                      Hot leads (80+) trigger instant advisor WhatsApp alerts and full CRM logging.
                    </p>
                  </div>
                </div>
              </FadeIn>
            </div>
          </div>
        </section>

        {/* 6. CORE FEATURES */}
        <section id="features" className="bg-cloud-white py-section-md lg:py-section-lg">
          <div className="max-w-[1200px] mx-auto px-container-pad flex flex-col gap-gutter-xl">
            <FadeIn inView className="max-w-2xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight text-balance">
                Everything your brokerage needs to turn inquiries into viewings
              </h2>
              <p className="font-body text-body-lg text-slate-gray text-pretty">
                Designed around how Dubai real estate teams actually operate across off-plan
                launches and secondary luxury sales.
              </p>
            </FadeIn>

            <StaggerContainer inView className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {[
                {
                  icon: 'bolt',
                  title: 'Instant AI Qualification',
                  sub: 'Sub-12 second response',
                  desc: 'Greets every portal and ad inquiry on WhatsApp immediately, confirming budget, bedroom count, and purchase timeline.',
                },
                {
                  icon: 'analytics',
                  title: 'Intent & Budget Scoring',
                  sub: '0–100 AI readiness score',
                  desc: 'Distinguishes cash-ready investors and pre-approved residents from casual browsers using clear, auditable scoring signals.',
                },
                {
                  icon: 'route',
                  title: 'Smart Advisor Routing',
                  sub: 'Community & language match',
                  desc: 'Assigns Palm, Downtown, or Dubai Hills inquiries to the right specialist based on language, availability, and deal tier.',
                },
                {
                  icon: 'translate',
                  title: 'Multilingual Conversations',
                  sub: 'EN, AR, RU, ZH native',
                  desc: 'Communicates fluently with international buyers in their preferred language while syncing clean English summaries to your CRM.',
                },
                {
                  icon: 'event_available',
                  title: 'Automated Viewing Booking',
                  sub: 'Direct calendar sync',
                  desc: 'Proposes available viewing slots to qualified buyers and sends calendar invites with property briefs to both parties.',
                },
                {
                  icon: 'sync_alt',
                  title: 'Two-Way CRM Sync',
                  sub: 'HubSpot, Salesforce & more',
                  desc: 'Eliminates manual data entry by writing structured lead fields, transcripts, and portal attribution directly into your CRM.',
                },
              ].map((feat) => (
                <StaggerItem key={feat.title}>
                  <motion.article
                    whileHover={prefersReduced ? undefined : { y: -2 }}
                    transition={{ duration: MOTION_DURATIONS.button, ease: MOTION_EASINGS.easeOut }}
                    className="flex flex-col gap-gutter-md p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm hover:shadow-md hover:border-royal-blue transition-colors h-full"
                  >
                    <header className="flex items-start gap-gutter-md">
                      <div className="inline-flex items-center justify-center w-11 h-11 rounded bg-blue-tint text-royal-blue shrink-0">
                        <span className="material-symbols-outlined text-title-lg">{feat.icon}</span>
                      </div>
                      <div className="flex flex-col gap-gutter-xs">
                        <h3 className="font-headline text-title-lg text-midnight">{feat.title}</h3>
                        <p className="font-body text-body-sm text-slate-gray">{feat.sub}</p>
                      </div>
                    </header>
                    <p className="font-body text-body-md text-slate-gray">{feat.desc}</p>
                  </motion.article>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* 7. PRODUCT INTERFACE SHOWCASE */}
        <section id="product-showcase" className="bg-pure-white py-section-lg lg:py-section-xl">
          <div className="max-w-[1200px] mx-auto px-container-pad flex flex-col gap-gutter-xl">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg">
              <div className="max-w-2xl flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight text-balance">
                  Inside the OMRAYA Command Center
                </h2>
                <p className="font-body text-body-lg text-slate-gray text-pretty">
                  Inspect live lead scores, AI qualification transcripts, and portal ROI in one
                  uncluttered workspace.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Product views"
                className="inline-flex p-gutter-xs rounded bg-cloud-white border border-border self-start"
              >
                {(
                  [
                    ['pipeline', 'Lead Pipeline'],
                    ['dossier', 'AI Dossier'],
                    ['analytics', 'Portal Analytics'],
                  ] as const
                ).map(([tabKey, label]) => (
                  <button
                    key={tabKey}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tabKey}
                    onClick={() => setActiveTab(tabKey)}
                    className={`relative px-gutter-md py-gutter-sm rounded font-body text-label-md transition-colors ${
                      activeTab === tabKey
                        ? 'text-deep-navy'
                        : 'text-slate-gray hover:text-midnight'
                    }`}
                  >
                    {activeTab === tabKey && (
                      <motion.span
                        layoutId={prefersReduced ? undefined : 'landing-showcase-tab'}
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded bg-pure-white shadow-sm"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <FadeIn inView className="bg-pure-white border border-border rounded-lg shadow-lg overflow-hidden">
              <div className="px-gutter-lg py-gutter-md bg-cloud-white border-b border-border flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <span className="font-headline text-label-md text-deep-navy">
                    OMRAYA Workspace · Dubai Brokerage HQ
                  </span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                    SYNCED WITH HUBSPOT
                  </span>
                </div>
                <span className="font-mono text-mono-md text-slate-gray tabular-nums">
                  Q4 Pipeline · 142 Active Qualified Leads
                </span>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {activeTab === 'pipeline' && (
                  <motion.div
                    key="pipeline"
                    variants={prefersReduced ? undefined : fadeInUpVariants}
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: MOTION_EASINGS.easeOut }}
                    className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border"
                  >
                  <div className="lg:col-span-8 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-cloud-white border-b border-border">
                        <tr>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Lead
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Source
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Community
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Budget
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            AI Score
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        <tr className="bg-blue-tint">
                          <td className="py-gutter-md px-gutter-md">
                            <div className="font-body text-label-lg text-on-blue-tint">
                              Tariq Al Mansoori
                            </div>
                            <div className="font-body text-body-sm text-on-blue-tint">
                              Cash Buyer · Viewing Thu
                            </div>
                          </td>
                          <td className="py-gutter-md px-gutter-md text-body-sm text-on-blue-tint">
                            Property Finder
                          </td>
                          <td className="py-gutter-md px-gutter-md text-body-md text-on-blue-tint">
                            Palm Jumeirah
                          </td>
                          <td className="py-gutter-md px-gutter-md font-mono text-mono-md text-on-blue-tint tabular-nums">
                            AED 14.5M
                          </td>
                          <td className="py-gutter-md px-gutter-md">
                            <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm tabular-nums">
                              94 / HOT
                            </span>
                          </td>
                        </tr>
                        <tr className="hover:bg-cloud-white">
                          <td className="py-gutter-md px-gutter-md">
                            <div className="font-body text-label-lg text-midnight">
                              Elena Petrova
                            </div>
                            <div className="font-body text-body-sm text-slate-gray">
                              Off-Plan · 3BR Villa
                            </div>
                          </td>
                          <td className="py-gutter-md px-gutter-md text-body-sm text-slate-gray">
                            Bayut
                          </td>
                          <td className="py-gutter-md px-gutter-md text-body-md text-midnight">
                            Dubai Hills
                          </td>
                          <td className="py-gutter-md px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                            AED 6.2M
                          </td>
                          <td className="py-gutter-md px-gutter-md">
                            <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm tabular-nums">
                              89 / HOT
                            </span>
                          </td>
                        </tr>
                        <tr className="hover:bg-cloud-white">
                          <td className="py-gutter-md px-gutter-md">
                            <div className="font-body text-label-lg text-midnight">
                              Vikram Mehta
                            </div>
                            <div className="font-body text-body-sm text-slate-gray">
                              Mortgage Pre-approved
                            </div>
                          </td>
                          <td className="py-gutter-md px-gutter-md text-body-sm text-slate-gray">
                            Meta Lead Ad
                          </td>
                          <td className="py-gutter-md px-gutter-md text-body-md text-midnight">
                            Downtown Dubai
                          </td>
                          <td className="py-gutter-md px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                            AED 3.8M
                          </td>
                          <td className="py-gutter-md px-gutter-md">
                            <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm tabular-nums">
                              82 / WARM
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="lg:col-span-4 p-gutter-lg bg-cloud-white flex flex-col gap-gutter-md">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-label-sm text-royal-blue">
                        AI QUALIFICATION SUMMARY
                      </span>
                      <span className="font-mono text-mono-md text-midnight tabular-nums">
                        94 / 100
                      </span>
                    </div>
                    <div>
                      <h3 className="font-headline text-title-lg text-midnight">
                        Tariq Al Mansoori
                      </h3>
                      <p className="font-body text-body-sm text-slate-gray">
                        Routed to Layla Al Mansoori · 11s response
                      </p>
                    </div>
                    <div className="bg-pure-white border border-border rounded-md p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex justify-between">
                        <span className="text-body-sm text-slate-gray">Financing</span>
                        <span className="text-label-md text-midnight">100% Cash Ready</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-body-sm text-slate-gray">Timeline</span>
                        <span className="text-label-md text-midnight">Within 30 Days</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-body-sm text-slate-gray">Viewing Slot</span>
                        <span className="text-label-md text-royal-blue">Thu, 4:00 PM GST</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'dossier' && (
                <motion.div
                  key="dossier"
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: MOTION_EASINGS.easeOut }}
                  className="p-gutter-lg md:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg"
                >
                  <div className="lg:col-span-7 flex flex-col gap-gutter-md">
                    <div className="flex items-center justify-between border-b border-border pb-gutter-sm">
                      <span className="font-headline text-title-md text-midnight">
                        WhatsApp AI Qualification Transcript
                      </span>
                      <span className="font-mono text-label-sm text-slate-gray">
                        AUTO-TRANSLATED TO EN
                      </span>
                    </div>
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="p-gutter-md rounded-md bg-cloud-white border border-border max-w-lg">
                        <div className="font-mono text-label-sm text-slate-gray mb-1">
                          BUYER · 10:14:02 GST
                        </div>
                        <p className="text-body-md text-midnight">
                          Hi, I saw the 4BR Signature Villa listing on Palm Jumeirah. Is it vacant on
                          transfer?
                        </p>
                      </div>
                      <div className="p-gutter-md rounded-md bg-deep-navy text-on-deep-navy max-w-lg self-end">
                        <div className="font-mono text-label-sm text-cyan-glow mb-1">
                          OMRAYA AI · 10:14:11 GST (9s)
                        </div>
                        <p className="text-body-md">
                          Hello Tariq! Yes, the villa is vacant on transfer. Are you looking to
                          purchase with cash or mortgage, and when would you like to view?
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="lg:col-span-5 bg-cloud-white border border-border rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                    <span className="font-mono text-label-sm text-royal-blue">
                      EXTRACTED CRM FIELDS
                    </span>
                    <div className="divide-y divide-border">
                      <div className="py-gutter-sm flex justify-between">
                        <span className="text-body-sm text-slate-gray">Intent</span>
                        <span className="text-label-md text-midnight">Primary Residence</span>
                      </div>
                      <div className="py-gutter-sm flex justify-between">
                        <span className="text-body-sm text-slate-gray">Verified Budget</span>
                        <span className="font-mono text-mono-md text-midnight">AED 15,000,000</span>
                      </div>
                      <div className="py-gutter-sm flex justify-between">
                        <span className="text-body-sm text-slate-gray">Payment Type</span>
                        <span className="text-label-md text-on-success-tint">Cash Buyer</span>
                      </div>
                      <div className="py-gutter-sm flex justify-between">
                        <span className="text-body-sm text-slate-gray">Viewing Booked</span>
                        <span className="text-label-md text-royal-blue">Thu · 4:00 PM</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'analytics' && (
                <motion.div
                  key="analytics"
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: MOTION_EASINGS.easeOut }}
                  className="p-gutter-lg md:p-gutter-xl grid grid-cols-1 md:grid-cols-3 gap-gutter-md"
                >
                  <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-1">
                    <span className="text-body-sm text-slate-gray">
                      Property Finder Qualified Rate
                    </span>
                    <span className="font-headline text-headline-md text-midnight tabular-nums">
                      41.8%
                    </span>
                    <span className="text-body-sm text-on-success-tint">
                      +14.2% vs. manual triage
                    </span>
                  </div>
                  <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-1">
                    <span className="text-body-sm text-slate-gray">Bayut Qualified Rate</span>
                    <span className="font-headline text-headline-md text-midnight tabular-nums">
                      36.4%
                    </span>
                    <span className="text-body-sm text-on-success-tint">10s median first reply</span>
                  </div>
                  <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-1">
                    <span className="text-body-sm text-slate-gray">Qualified Pipeline Value</span>
                    <span className="font-headline text-headline-md text-royal-blue tabular-nums">
                      AED 412M
                    </span>
                    <span className="text-body-sm text-slate-gray">
                      Last 30 days across 18 advisors
                    </span>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </FadeIn>
          </div>
        </section>

        {/* 8. HOW IT WORKS */}
        <section id="how-it-works" className="bg-cloud-white py-section-md lg:py-section-lg">
          <div className="max-w-[1200px] mx-auto px-container-pad flex flex-col gap-gutter-xl">
            <FadeIn inView className="max-w-2xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight text-balance">
                Live in your brokerage in under 48 hours
              </h2>
              <p className="font-body text-body-lg text-slate-gray text-pretty">
                No complex engineering project. Connect your portals and CRM, set your qualification
                rules, and let OMRAYA handle the first response.
              </p>
            </FadeIn>
            <StaggerContainer inView className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {[
                {
                  step: 'STEP 1',
                  icon: 'hub',
                  tint: 'bg-blue-tint text-royal-blue',
                  title: 'Connect Portals & WhatsApp',
                  body: 'Link Property Finder, Bayut, Meta Lead Ads, and your WhatsApp Business API alongside HubSpot or Salesforce.',
                },
                {
                  step: 'STEP 2',
                  icon: 'psychology',
                  tint: 'bg-cyan-tint text-on-cyan-tint',
                  title: 'AI Qualifies Every Lead',
                  body: 'OMRAYA replies in seconds, verifies AED budget, financing readiness, and preferred Dubai communities in English or Arabic.',
                },
                {
                  step: 'STEP 3',
                  icon: 'verified',
                  tint: 'bg-blue-tint text-royal-blue',
                  title: 'Advisors Close Qualified Deals',
                  body: 'High-scoring buyers are booked directly onto the right advisor calendar with a complete dossier waiting in your CRM.',
                },
              ].map((item) => (
                <StaggerItem key={item.step}>
                  <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md h-full hover:border-royal-blue/40 transition-colors">
                    <div className="flex items-center justify-between">
                      <div
                        className={`inline-flex items-center justify-center w-11 h-11 rounded ${item.tint}`}
                      >
                        <span className="material-symbols-outlined text-title-lg">{item.icon}</span>
                      </div>
                      <span className="font-mono text-label-sm text-slate-gray">{item.step}</span>
                    </div>
                    <h3 className="font-headline text-title-lg text-midnight">{item.title}</h3>
                    <p className="font-body text-body-md text-slate-gray">{item.body}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* 9. BENEFITS */}
        <section className="bg-pure-white py-section-md lg:py-section-lg">
          <div className="max-w-[1200px] mx-auto px-container-pad flex flex-col gap-gutter-xl">
            <FadeIn inView className="max-w-2xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight text-balance">
                Measurable impact from week one
              </h2>
              <p className="font-body text-body-lg text-slate-gray text-pretty">
                When every buyer receives a fast, informed reply, your advisors spend their time on
                viewings and offers—not cold follow-ups.
              </p>
            </FadeIn>
            <StaggerContainer inView className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
              {[
                {
                  metric: '3.4x',
                  color: 'text-royal-blue',
                  title: 'More Qualified Viewings',
                  desc: 'Capture high-intent portal leads before they move on to another brokerage.',
                },
                {
                  metric: '62%',
                  color: 'text-deep-navy',
                  title: 'Less Agent Triage Time',
                  desc: 'Eliminate repetitive qualifying calls and manual CRM note entry.',
                },
                {
                  metric: '11s',
                  color: 'text-royal-blue',
                  title: 'Median Response Time',
                  desc: 'Consistent first-touch SLA across evenings, weekends, and off-plan launches.',
                },
                {
                  metric: '100%',
                  color: 'text-deep-navy',
                  title: 'Structured CRM Records',
                  desc: 'Every budget, community, and source tag logged automatically.',
                },
              ].map((b) => (
                <StaggerItem key={b.title}>
                  <div className="p-gutter-lg rounded-lg bg-cloud-white border border-border flex flex-col gap-gutter-sm h-full">
                    <span
                      className={`font-headline text-headline-lg-mobile md:text-headline-lg tabular-nums ${b.color}`}
                    >
                      {b.metric}
                    </span>
                    <h3 className="font-headline text-title-md text-midnight">{b.title}</h3>
                    <p className="font-body text-body-sm text-slate-gray">{b.desc}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* 10. TARGET AUDIENCE */}
        <section className="bg-cloud-white py-section-md lg:py-section-lg">
          <div className="max-w-[1200px] mx-auto px-container-pad flex flex-col gap-gutter-xl">
            <FadeIn inView className="max-w-2xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight text-balance">
                Built for ambitious Dubai real estate teams
              </h2>
              <p className="font-body text-body-lg text-slate-gray text-pretty">
                Tailored workflows for luxury secondary specialists, high-volume off-plan teams, and
                multi-branch brokerages.
              </p>
            </FadeIn>

            <StaggerContainer inView className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {[
                {
                  title: 'Luxury Brokerages',
                  tag: 'AED 10M+',
                  tagStyle: 'bg-cyan-tint text-on-cyan-tint',
                  desc: 'Deliver white-glove, immediate responses to HNW buyers inquiring on Palm Jumeirah, Emirates Hills, and Downtown penthouses.',
                  cta: 'See Luxury Workflow',
                },
                {
                  title: 'Off-Plan Sales Teams',
                  tag: 'LAUNCHES',
                  tagStyle: 'bg-blue-tint text-on-blue-tint',
                  desc: 'Absorb 500+ launch-day inquiries from Emaar, Nakheel, and Damac campaigns without dropping a single qualified investor.',
                  cta: 'See Off-Plan Workflow',
                },
                {
                  title: 'Enterprise Agencies',
                  tag: '50+ AGENTS',
                  tagStyle: 'bg-cloud-white border border-border text-midnight',
                  desc: 'Enforce response-time SLAs, standardize CRM hygiene, and track branch-level ROI from a single executive dashboard.',
                  cta: 'See Enterprise Setup',
                },
              ].map((aud) => (
                <StaggerItem key={aud.title}>
                  <motion.article
                    whileHover={prefersReduced ? undefined : { y: -2 }}
                    transition={{ duration: MOTION_DURATIONS.button, ease: MOTION_EASINGS.easeOut }}
                    className="flex flex-col justify-between gap-gutter-md p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm hover:shadow-md transition-shadow h-full"
                  >
                    <div className="flex flex-col gap-gutter-md">
                      <header className="flex items-center justify-between gap-gutter-sm">
                        <h3 className="font-headline text-title-lg text-midnight">{aud.title}</h3>
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${aud.tagStyle}`}
                        >
                          {aud.tag}
                        </span>
                      </header>
                      <p className="font-body text-body-md text-slate-gray">{aud.desc}</p>
                    </div>
                    <footer className="pt-gutter-md border-t border-border">
                      <button
                        type="button"
                        onClick={() => setDemoModalOpen(true)}
                        className="inline-flex items-center gap-gutter-xs font-body text-label-md text-royal-blue hover:underline"
                      >
                        <span>{aud.cta}</span>
                        <span className="material-symbols-outlined text-title-md">arrow_forward</span>
                      </button>
                    </footer>
                  </motion.article>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* 11. FAQ */}
        <section id="faq" className="bg-pure-white py-section-md lg:py-section-lg">
          <div className="max-w-[1200px] mx-auto px-container-pad grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <FadeIn inView className="lg:col-span-4 flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight text-balance">
                Frequently asked questions
              </h2>
              <p className="font-body text-body-md text-slate-gray text-pretty">
                Clear answers on portal integrations, Arabic &amp; multilingual support, and CRM
                data security.
              </p>
            </FadeIn>
            <div className="lg:col-span-8 flex flex-col gap-gutter-md">
              {[
                {
                  q: 'How quickly does OMRAYA connect to our existing CRM and portals?',
                  a: 'Most Dubai brokerages connect Property Finder, Bayut, WhatsApp Business API, and HubSpot or Salesforce in under 48 hours with guided onboarding.',
                },
                {
                  q: 'Does OMRAYA qualify leads in Arabic as well as English?',
                  a: 'Yes. OMRAYA conducts natural conversations in English, Arabic, Russian, and Mandarin while logging structured English qualification summaries into your CRM.',
                },
                {
                  q: 'Can we set custom scoring rules for off-plan vs. secondary sales?',
                  a: 'Yes. You can define separate qualification criteria, minimum AED budgets, and routing rules for off-plan launches, secondary sales, and luxury rentals.',
                },
                {
                  q: 'How does advisor handoff work once a buyer is qualified?',
                  a: 'As soon as a lead crosses your score threshold, OMRAYA alerts the matched specialist via WhatsApp or Slack with the full buyer dossier and booked viewing time.',
                },
                {
                  q: 'Is our brokerage lead data kept private and secure?',
                  a: 'All brokerage data is encrypted in transit and at rest, strictly isolated per tenant, and never used to train models for competing agencies.',
                },
              ].map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={faq.q}
                    className="bg-pure-white border border-border rounded-md overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-gutter-md p-gutter-lg text-left hover:bg-cloud-white transition-colors"
                    >
                      <span className="font-body text-title-md text-midnight">{faq.q}</span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.2, ease: MOTION_EASINGS.easeOut }}
                        className="material-symbols-outlined text-title-lg text-slate-gray shrink-0"
                        aria-hidden="true"
                      >
                        expand_more
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          variants={prefersReduced ? undefined : collapseVariants}
                          initial={prefersReduced ? { opacity: 1 } : 'hidden'}
                          animate={prefersReduced ? { opacity: 1 } : 'visible'}
                          exit={prefersReduced ? { opacity: 0 } : 'exit'}
                          className="overflow-hidden"
                        >
                          <div className="px-gutter-lg pb-gutter-lg pt-gutter-xs border-t border-border">
                            <p className="font-body text-body-md text-slate-gray">{faq.a}</p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 12. FINAL CTA */}
        <section className="relative bg-deep-navy text-on-deep-navy py-section-lg lg:py-section-xl overflow-hidden">
          <div className="cta-lighting absolute inset-0 pointer-events-none" aria-hidden="true" />
          <div className="relative max-w-[1200px] mx-auto px-container-pad text-center flex flex-col items-center gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full bg-navy-surface border border-navy-border">
              <span className="w-2 h-2 rounded-full bg-electric-cyan" />
              <span className="font-body text-label-md text-cyan-glow">Ready in 48 Hours</span>
            </div>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-deep-navy max-w-2xl text-balance">
              Turn every Dubai property inquiry into a qualified viewing
            </h2>
            <p className="font-body text-body-lg text-navy-muted max-w-xl text-pretty">
              See how OMRAYA qualifies live Property Finder, Bayut, and WhatsApp leads for your
              brokerage in a 20-minute walkthrough.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-xs">
              <button
                type="button"
                onClick={() => void enterDemoWorkspace('AGENCY_ADMIN', 'dashboard')}
                className="inline-flex items-center justify-center gap-gutter-sm h-12 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-lg hover:bg-royal-blue-hover transition-colors"
              >
                <span>Open Agency Workspace</span>
                <span className="material-symbols-outlined text-title-lg">arrow_forward</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('register')}
                className="inline-flex items-center justify-center gap-gutter-sm h-12 px-gutter-lg rounded bg-navy-surface text-on-navy-surface border border-navy-border font-body text-label-lg hover:bg-deep-navy transition-colors"
              >
                <span>Register Brokerage</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* 13. FOOTER */}
      <footer className="bg-midnight text-on-midnight border-t border-navy-border py-section-sm">
        <div className="max-w-[1200px] mx-auto px-container-pad flex flex-col gap-gutter-xl">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
            <div className="md:col-span-5 flex flex-col gap-gutter-md">
              <BrandLogo variant="dark" />
              <p className="font-body text-body-md text-navy-muted max-w-sm">
                AI Lead Intelligence built for Dubai real estate agencies and brokerage firms.
              </p>
            </div>
            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-gutter-lg">
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-body text-label-md text-on-midnight">Platform</span>
                <button
                  type="button"
                  onClick={() => scrollToSection('solution')}
                  className="text-left text-body-sm text-navy-muted hover:text-on-midnight"
                >
                  Solution
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="text-left text-body-sm text-navy-muted hover:text-on-midnight"
                >
                  Core Features
                </button>
                <button
                  type="button"
                  onClick={() => navigate('platform-dashboard')}
                  className="text-left text-body-sm text-navy-muted hover:text-on-midnight"
                >
                  Platform Admin Console
                </button>
              </div>
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-body text-label-md text-on-midnight">Access</span>
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="text-left text-body-sm text-navy-muted hover:text-on-midnight"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => navigate('register')}
                  className="text-left text-body-sm text-navy-muted hover:text-on-midnight"
                >
                  Agency Registration
                </button>
                <button
                  type="button"
                  onClick={() => setDemoModalOpen(true)}
                  className="text-left text-body-sm text-navy-muted hover:text-on-midnight"
                >
                  Book a Demo
                </button>
              </div>
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-body text-label-md text-on-midnight">Dubai HQ</span>
                <span className="text-body-sm text-navy-muted">DIFC Gate Avenue, Dubai, UAE</span>
                <span className="text-body-sm text-navy-muted">hello@omraya.ai</span>
              </div>
            </div>
          </div>
          <div className="pt-gutter-md border-t border-navy-border flex flex-col sm:flex-row items-center justify-between gap-gutter-sm text-body-sm text-navy-muted">
            <span>© 2026 OMRAYA Technologies. All rights reserved.</span>
            <span className="font-mono text-label-sm">DUBAI · UNITED ARAB EMIRATES</span>
          </div>
        </div>
      </footer>

      {/* BOOK DEMO MODAL */}
      <AnimatedModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg shadow-2xl flex flex-col gap-gutter-md"
        ariaLabel="Book an OMRAYA Walkthrough"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-title-lg text-midnight">
            Book an OMRAYA Walkthrough
          </h3>
          <button
            type="button"
            onClick={() => setDemoModalOpen(false)}
            className="text-slate-gray hover:text-midnight"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        {demoSuccess ? (
          <div className="flex flex-col gap-gutter-md py-gutter-sm">
            <div className="p-gutter-md rounded bg-success-tint text-on-success-tint text-body-md">
              {demoSuccess}
            </div>
            <button
              type="button"
              onClick={() => setDemoModalOpen(false)}
              className="h-11 rounded bg-royal-blue text-on-royal-blue font-body text-label-md"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleBookDemo} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label className="text-label-md text-midnight">Full Name *</label>
              <input
                required
                value={demoForm.fullName}
                onChange={(e) => setDemoForm((f) => ({ ...f, fullName: e.target.value }))}
                placeholder="Tariq Al Mansoori"
                className="h-11 px-gutter-md rounded-md border border-border focus:border-royal-blue focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-label-md text-midnight">Work Email *</label>
              <input
                type="email"
                required
                value={demoForm.email}
                onChange={(e) => setDemoForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="tariq@brokerage.ae"
                className="h-11 px-gutter-md rounded-md border border-border focus:border-royal-blue focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-label-md text-midnight">Brokerage Name *</label>
              <input
                required
                value={demoForm.agencyName}
                onChange={(e) => setDemoForm((f) => ({ ...f, agencyName: e.target.value }))}
                placeholder="OMRAYA Prime Properties"
                className="h-11 px-gutter-md rounded-md border border-border focus:border-royal-blue focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-label-md text-midnight">Advisor Team Size</label>
              <select
                value={demoForm.teamSize}
                onChange={(e) => setDemoForm((f) => ({ ...f, teamSize: e.target.value }))}
                className="h-11 px-gutter-md rounded-md border border-border focus:border-royal-blue focus:outline-none"
              >
                <option>1-14 Advisors</option>
                <option>15-50 Advisors</option>
                <option>50+ Advisors</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={demoSubmitting}
              className="h-11 rounded bg-royal-blue text-on-royal-blue font-body text-label-lg hover:bg-royal-blue-hover"
            >
              {demoSubmitting ? 'Scheduling...' : 'Request Demo'}
            </button>
          </form>
        )}
      </AnimatedModal>
    </div>
  );
};
