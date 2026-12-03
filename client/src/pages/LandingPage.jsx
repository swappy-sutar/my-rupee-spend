import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BellRing,
  CheckCircle2,
  ChevronDown,
  Heart,
  IndianRupee,
  LogIn,
  PlaneTakeoff,
  Receipt,
  Repeat,
  Rocket,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import goldRupeeImg from '../assets/login-page-images/gold-Rupee.png';
import savingsTargetImg from '../assets/login-page-images/savings-target.png';
import { PublicFooter, PublicNavbar } from '../components/layout/PublicChrome';

const HERO_TRIP_SLIDES = [
  {
    title: 'Goa Anniversary Trip',
    subtitle: 'Shared with Maya • 8 expenses',
    amount: '₹48,600',
  },
  {
    title: 'Manali Winter Getaway',
    subtitle: 'Shared with 4 friends • 12 expenses',
    amount: '₹32,450',
  },
  {
    title: 'Udaipur Weekend Escape',
    subtitle: 'Couple ledger • 6 expenses',
    amount: '₹21,800',
  },
  {
    title: 'Coorg Coffee Retreat',
    subtitle: 'Shared with Rohan • 5 expenses',
    amount: '₹18,240',
  },
];

const WEEKLY_BARS = [
  { day: 'Mon', height: '45%', opacity: 'bg-white/35', amount: '₹605.00' },
  { day: 'Tue', height: '68%', opacity: 'bg-white/50', amount: '₹915.00' },
  { day: 'Wed', height: '38%', opacity: 'bg-white/35', amount: '₹510.00' },
  { day: 'Thu', height: '92%', opacity: 'bg-white', amount: '₹1,240.00' },
  { day: 'Fri', height: '58%', opacity: 'bg-white/50', amount: '₹780.00' },
  { day: 'Sat', height: '74%', opacity: 'bg-white/60', amount: '₹995.00' },
  { day: 'Sun', height: '32%', opacity: 'bg-white/35', amount: '₹383.00' },
];

const FEATURE_PILLARS = [
  {
    icon: Receipt,
    tag: 'UPI • Card • Cash',
    title: 'Smart Expense & Income Tracking',
    description:
      'Log transactions in seconds with custom categories and payment methods across UPI, Card, and Cash.',
  },
  {
    icon: BellRing,
    tag: '80% Alerts',
    title: 'Monthly Budgets & 80% Alerts',
    description:
      'Set overall or category spending caps and get notified calmly at 80% utilization before overspending.',
  },
  {
    icon: Repeat,
    tag: 'Auto-Schedule',
    title: 'Recurring Expenses',
    description:
      'Automate rent, fiber internet, and streaming subscriptions on daily, weekly, monthly, or yearly schedules.',
  },
  {
    icon: Users,
    tag: 'Split & Settle',
    title: 'Shared Trips & Split Settlements',
    description:
      'Plan trips with your partner or group, log shared expenses, and settle net balances with zero spreadsheet math.',
  },
  {
    icon: BarChart3,
    tag: '6-Month Charts',
    title: 'Financial Reports & Analytics',
    description:
      'Visual spending trends, category breakdowns, 6-month Income vs Expense cashflow charts, and custom date filters.',
  },
  {
    icon: IndianRupee,
    tag: '₹ & IST Native',
    title: 'INR & IST Native',
    description:
      'Built from the ground up with Indian Rupee (₹) lakh/crore formatting and Asia/Kolkata timezone accuracy.',
  },
];

const STEPS = [
  {
    num: '1',
    title: 'Create your account',
    description: 'Sign up free with INR and Asia/Kolkata (IST) configured out of the box.',
  },
  {
    num: '2',
    title: 'Set budgets & categories',
    description: 'Add your monthly cap, recurring bills, and custom spending categories.',
  },
  {
    num: '3',
    title: 'Track solo or split trips together',
    description: 'Log daily UPI spends, watch 6-month cashflow reports, and settle shared trips.',
  },
];

const FAQS = [
  {
    question: 'Is my₹spend free for personal and couple tracking?',
    answer:
      'Yes. Personal expense tracking, monthly budgets, recurring bills, and shared trip ledgers are free to start with no hidden paywalls.',
  },
  {
    question: 'How do couple & shared trips work?',
    answer:
      'Create a trip, invite your partner or travel group by email, and log expenses under that trip. Net settlements update automatically.',
  },
  {
    question: 'Can I automate rent, Wi-Fi, and subscriptions?',
    answer:
      'Yes. Set any recurring expense to repeat daily, weekly, monthly, or yearly so fixed bills are always accounted for in your budget.',
  },
  {
    question: 'Does it support Dark Mode and private data?',
    answer:
      'Every screen supports one-tap Light & Dark theme parity, and your personal ledger stays strictly private unless you invite someone to a shared trip.',
  },
];

export function LandingPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [slideState, setSlideState] = useState({ current: 0, prev: -1 });
  const [hoveredBarIndex, setHoveredBarIndex] = useState(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideState((s) => ({
        current: (s.current + 1) % HERO_TRIP_SLIDES.length,
        prev: s.current,
      }));
    }, 3500);
    return () => window.clearInterval(timer);
  }, []);

  const tripSlideIndex = slideState.current;

  const toggleFaq = (idx) => {
    setOpenFaqIndex((prev) => (prev === idx ? -1 : idx));
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-sw-bg text-sw-text">
      {/* Cinematic Ambient Background Layers */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-40 dark:opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(rgb(var(--sw-primary-rgb) / 0.25) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
            maskImage: 'radial-gradient(ellipse 80% 65% at 50% 20%, #000 30%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 65% at 50% 20%, #000 30%, transparent 100%)',
          }}
        />
        <div
          className="animate-auth-aurora absolute -top-32 left-1/4 h-[520px] w-[520px] rounded-full blur-3xl"
          style={{
            '--aurora-duration': '16s',
            background:
              'radial-gradient(circle, rgba(141, 81, 250, 0.2) 0%, rgba(109, 40, 217, 0.06) 45%, transparent 72%)',
          }}
        />
        <div
          className="animate-auth-aurora absolute right-0 top-1/3 h-[460px] w-[460px] rounded-full blur-3xl"
          style={{
            '--aurora-duration': '20s',
            '--aurora-delay': '-5s',
            background:
              'radial-gradient(circle, rgba(109, 40, 217, 0.16) 0%, rgba(141, 81, 250, 0.05) 50%, transparent 75%)',
          }}
        />
      </div>

      {/* 1. Sticky Glass Navbar */}
      <PublicNavbar />

      <main id="top" className="relative z-10 flex-1">
        {/* 2. Cinematic Hero Section */}
        <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-10 md:px-8 lg:grid-cols-12 lg:gap-12 lg:pt-14">
          {/* Left Copy */}
          <div className="animate-auth-panel flex flex-col gap-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-violet-200 bg-violet-100/80 px-3.5 py-1.5 text-xs font-semibold text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300">
              <BadgeCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Built for India • INR (₹) &amp; Asia/Kolkata (IST)</span>
            </div>

            <h1 className="text-balance text-4xl font-bold tracking-tight text-sw-text sm:text-5xl">
              Master every rupee together.
            </h1>

            <p className="max-w-prose text-pretty text-base leading-relaxed text-sw-muted sm:text-lg">
              Track daily UPI &amp; card expenses, set monthly budgets with calm 80% alerts, automate
              recurring bills, and split couple or group trips—all in one native INR workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/register"
                className="sw-btn-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold shadow-lg shadow-violet-600/30"
              >
                <Rocket className="h-4 w-4" aria-hidden="true" />
                <span>Start Tracking Free</span>
              </Link>

              <Link
                to="/login"
                className="sw-btn-secondary inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-sw-border pt-5">
              <div>
                <p className="text-lg font-bold text-sw-text sm:text-xl">UPI &amp; Card</p>
                <p className="text-xs text-sw-muted">Instant categorization</p>
              </div>
              <div>
                <p className="text-lg font-bold text-sw-text sm:text-xl">80% Alerts</p>
                <p className="text-xs text-sw-muted">Proactive budget caps</p>
              </div>
              <div>
                <p className="text-lg font-bold text-sw-text sm:text-xl">Auto-Split</p>
                <p className="text-xs text-sw-muted">Couple &amp; trip ledgers</p>
              </div>
            </div>
          </div>

          {/* Right Frosted Glass Dashboard Preview + Floating 3D Assets */}
          <div className="animate-auth-panel relative flex flex-col gap-4 lg:col-span-6">
            <div
              className="sw-card relative z-10 flex flex-col gap-4 overflow-hidden rounded-2xl p-6 shadow-[0_24px_70px_-16px_rgba(109,40,217,0.28)] backdrop-blur-xl"
              style={{ backgroundColor: 'rgb(var(--sw-surface-rgb) / 0.84)' }}
            >
              <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/60 to-transparent" />

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-sw-muted">December Overview • IST</p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums text-sw-text sm:text-3xl">
                    ₹1,48,200.50
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-gradient-to-r from-violet-600 to-purple-600 px-3 py-1 font-mono text-xs font-semibold text-white shadow-sm">
                  INR ₹
                </span>
              </div>

              {/* Income vs Expenses Mini Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-sw-border/70 bg-sw-elevated/70 p-3.5">
                  <p className="text-xs font-medium text-sw-muted">Monthly Income</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-sw-text sm:text-xl">
                    ₹64,000.00
                  </p>
                </div>
                <div className="rounded-xl border border-sw-border/70 bg-sw-elevated/70 p-3.5">
                  <p className="text-xs font-medium text-sw-muted">Monthly Expenses</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-violet-600 dark:text-violet-400 sm:text-xl">
                    ₹24,804.00
                  </p>
                </div>
              </div>

              {/* Monthly Budget Progress Bar */}
              <div className="flex flex-col gap-2 rounded-xl border border-sw-border/70 bg-sw-elevated/70 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-sw-text">Monthly Budget (₹40,000)</span>
                  <span className="font-mono font-medium tabular-nums text-violet-600 dark:text-violet-400">
                    62% • ₹15,196 left
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-sw-border">
                  <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-violet-600 to-purple-500" />
                </div>
              </div>

              {/* Weekly Spending Bar Chart */}
              <div className="flex flex-col gap-3 rounded-xl bg-gradient-to-br from-violet-700 to-purple-600 p-4 text-white shadow-inner">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    {hoveredBarIndex !== null
                      ? `Weekly Spending • ${WEEKLY_BARS[hoveredBarIndex].day}`
                      : 'Weekly Spending'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {hoveredBarIndex !== null ? WEEKLY_BARS[hoveredBarIndex].amount : '₹5,428.00'}
                  </span>
                </div>
                <div
                  className="grid h-20 grid-cols-7 items-end gap-2 pt-2"
                  onMouseLeave={() => setHoveredBarIndex(null)}
                >
                  {WEEKLY_BARS.map((bar, idx) => {
                    const isHovered = hoveredBarIndex === idx;
                    const isDimmed = hoveredBarIndex !== null && !isHovered;
                    return (
                      <div
                        key={bar.day}
                        onMouseEnter={() => setHoveredBarIndex(idx)}
                        className="group relative flex h-full cursor-pointer flex-col items-center justify-end gap-1.5"
                      >
                        <div
                          className={`pointer-events-none absolute -top-6 z-10 whitespace-nowrap rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-violet-700 shadow-md transition-all duration-200 ${
                            isHovered ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
                          }`}
                        >
                          {bar.amount}
                        </div>
                        <div className="flex w-full flex-1 items-end">
                          <div
                            className={`w-full origin-bottom rounded-t transition-all duration-200 ease-out ${
                              isHovered
                                ? 'scale-y-105 bg-white shadow-[0_0_16px_rgba(255,255,255,0.5)]'
                                : isDimmed
                                  ? `${bar.opacity} opacity-45`
                                  : bar.opacity
                            }`}
                            style={{ height: bar.height }}
                          />
                        </div>
                        <span
                          className={`text-[10px] font-medium transition-colors duration-200 ${
                            isHovered ? 'text-white' : 'text-violet-200/75'
                          }`}
                        >
                          {bar.day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Floating Recent Shared Trip Card + 3D Illustrations */}
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
              <div
                className="sw-card flex items-center justify-between gap-3 rounded-xl p-4 backdrop-blur-xl sm:col-span-8"
                style={{ backgroundColor: 'rgb(var(--sw-surface-rgb) / 0.88)' }}
              >
                <div className="relative h-11 flex-1 overflow-hidden">
                  {HERO_TRIP_SLIDES.map((slide, idx) => {
                    const isActive = idx === slideState.current;
                    const isExiting = idx === slideState.prev;
                    let stateClasses =
                      'pointer-events-none translate-y-3 scale-[0.98] opacity-0 transition-none';
                    if (isActive) {
                      stateClasses =
                        'translate-y-0 scale-100 opacity-100 transition-all duration-500 ease-out';
                    } else if (isExiting) {
                      stateClasses =
                        'pointer-events-none -translate-y-3 scale-[0.98] opacity-0 transition-all duration-500 ease-out';
                    }

                    return (
                      <div
                        key={slide.title}
                        aria-hidden={!isActive}
                        className={`absolute inset-0 flex items-center justify-between gap-3 ${stateClasses}`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                            <PlaneTakeoff className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-sw-text">
                              {slide.title}
                            </p>
                            <p className="truncate text-xs text-sw-muted">{slide.subtitle}</p>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-violet-600 dark:text-violet-400">
                          {slide.amount}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex shrink-0 flex-col items-center gap-1 pl-1" aria-hidden="true">
                  {HERO_TRIP_SLIDES.map((slide, idx) => (
                    <span
                      key={slide.title}
                      className={`w-1 rounded-full transition-all duration-300 ${
                        idx === tripSlideIndex
                          ? 'h-3 bg-violet-600 dark:bg-violet-400'
                          : 'h-1 bg-sw-border'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="hidden grid-cols-2 gap-3 sm:col-span-4 sm:grid">
                <div className="sw-card animate-auth-float-a flex h-20 items-center justify-center rounded-xl p-2">
                  <img
                    src={goldRupeeImg}
                    alt="3D Gold Rupee coin"
                    className="h-14 w-14 object-contain drop-shadow-md"
                  />
                </div>
                <div className="sw-card animate-auth-float-b flex h-20 items-center justify-center rounded-xl p-2">
                  <img
                    src={savingsTargetImg}
                    alt="3D Savings target"
                    className="h-14 w-14 object-contain drop-shadow-md"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Core Features Bento Grid (6 Cards) */}
        <section
          id="features"
          className="mx-auto flex max-w-7xl flex-col gap-7 px-4 pb-16 md:px-8"
        >
          <div className="flex max-w-2xl flex-col gap-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-sw-text sm:text-3xl">
              Six pillars for calm personal &amp; couple finance
            </h2>
            <p className="text-base text-sw-muted">
              Everything required to log daily spending, protect your monthly budget, and settle
              shared trips cleanly.
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-12">
            {FEATURE_PILLARS.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="sw-card group relative flex flex-col gap-4 overflow-hidden rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-violet-400/50 hover:shadow-[0_20px_48px_-14px_rgba(109,40,217,0.32)] md:col-span-4"
                >
                  <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/45 to-transparent opacity-50 transition-opacity duration-300 group-hover:opacity-100" />
                  <div
                    className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                    style={{ background: 'rgba(139, 92, 246, 0.16)' }}
                  />

                  <div className="relative flex items-center justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-200/80 bg-violet-100/80 text-violet-700 transition-all duration-300 group-hover:scale-105 group-hover:border-violet-500 group-hover:bg-violet-600 group-hover:text-white group-hover:shadow-lg group-hover:shadow-violet-600/25 dark:border-violet-400/25 dark:bg-violet-500/15 dark:text-violet-300 dark:group-hover:bg-violet-500 dark:group-hover:text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full border border-sw-border/80 bg-sw-surface-elevated/90 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-sw-muted">
                      {feature.tag}
                    </span>
                  </div>

                  <div className="relative flex flex-col gap-1.5">
                    <h3 className="text-base font-semibold text-sw-text">{feature.title}</h3>
                    <p className="text-sm leading-relaxed text-sw-muted">{feature.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 4. Couple & Shared Trips Spotlight Section */}
        <section id="shared-trips" className="mx-auto max-w-7xl px-4 pb-16 md:px-8">
          <div className="sw-card relative grid grid-cols-1 items-center gap-8 overflow-hidden rounded-2xl p-6 md:p-8 lg:grid-cols-12">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/50 to-transparent" />
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full blur-3xl"
              style={{ background: 'rgba(139, 92, 246, 0.14)' }}
            />

            <div className="relative flex flex-col gap-4 lg:col-span-6">
              <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-pink-200 bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-700 dark:border-pink-500/30 dark:bg-pink-500/15 dark:text-pink-300">
                <Heart className="h-3.5 w-3.5 fill-pink-500/20" aria-hidden="true" />
                <span>Couple &amp; Group Travel Spotlight</span>
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-sw-text sm:text-3xl">
                Plan trips together. Settle balances in one glance.
              </h2>

              <p className="text-base leading-relaxed text-sw-muted">
                Create a Shared Trip like Goa Anniversary Trip, invite your partner or friends by
                email, log stays and activities as you go, and let my₹spend compute exact net
                settlements.
              </p>

              <ul className="flex flex-col gap-3 text-sm text-sw-text">
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>Invite partners by email with instant trip ledger sync</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>Log flights, beach dinners, and scooter rentals in INR</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>One-line net settlement summary with zero manual math</span>
                </li>
              </ul>
            </div>

            <div className="relative flex flex-col gap-4 rounded-2xl border border-sw-border bg-sw-elevated/90 p-5 shadow-lg shadow-violet-950/5 lg:col-span-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-500 text-white shadow-md shadow-violet-600/25">
                    <PlaneTakeoff className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-sw-text">Goa Anniversary Trip</p>
                    <p className="text-xs text-sw-muted">Dec 18 – Dec 22 • 2 travelers</p>
                  </div>
                </div>
                <span className="rounded-full bg-violet-100 px-3 py-1 font-mono text-sm font-semibold tabular-nums text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                  ₹48,600.00
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-sw-border bg-sw-surface px-3.5 py-3 text-sm shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-100 text-xs font-bold text-pink-700 dark:bg-pink-500/20 dark:text-pink-300">
                      M
                    </span>
                    <span className="text-sw-text">Boutique Resort Stay (Paid by Maya)</span>
                  </div>
                  <span className="shrink-0 font-mono font-semibold tabular-nums text-sw-text">
                    ₹28,000.00
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-sw-border bg-sw-surface px-3.5 py-3 text-sm shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                      A
                    </span>
                    <span className="text-sw-text">Flights &amp; Cab Transfers (Paid by Aarav)</span>
                  </div>
                  <span className="shrink-0 font-mono font-semibold tabular-nums text-sw-text">
                    ₹19,500.00
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-200 bg-gradient-to-r from-violet-100/90 via-purple-100/80 to-fuchsia-100/80 px-4 py-3 text-sm font-semibold text-violet-800 dark:border-violet-500/30 dark:from-violet-500/20 dark:via-purple-500/15 dark:to-fuchsia-500/15 dark:text-violet-200">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-violet-600 dark:bg-violet-400" />
                  Net Settlement
                </span>
                <span className="font-mono tabular-nums">Aarav owes Maya ₹4,250.00</span>
              </div>
            </div>
          </div>
        </section>

        {/* 5. How It Works (3-Step Flow) */}
        <section
          id="how-it-works"
          className="mx-auto flex max-w-7xl flex-col gap-7 px-4 pb-16 md:px-8"
        >
          <div className="flex max-w-2xl flex-col gap-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-sw-text sm:text-3xl">
              Up and running in three calm steps
            </h2>
            <p className="text-base text-sw-muted">
              Start solo in under a minute, then invite your partner whenever a trip comes up.
            </p>
          </div>

          <div className="relative grid grid-cols-1 gap-5 md:grid-cols-3">
            {STEPS.map((step) => (
              <article
                key={step.num}
                className="sw-card group relative flex flex-col gap-4 overflow-hidden rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-[0_18px_40px_-14px_rgba(109,40,217,0.28)]"
              >
                <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/45 to-transparent opacity-60 transition-opacity group-hover:opacity-100" />
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-500 font-mono text-sm font-bold text-white shadow-lg shadow-violet-600/30 ring-1 ring-white/20">
                    0{step.num}
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    Step 0{step.num}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-base font-semibold text-sw-text">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-sw-muted">{step.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 6. FAQ Accordion & Final CTA Banner */}
        <section id="faq" className="mx-auto flex max-w-7xl flex-col gap-12 px-4 pb-16 md:px-8">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-3 lg:col-span-5">
              <span className="inline-flex w-fit items-center rounded-full border border-violet-200 bg-violet-100/80 px-3 py-1 text-xs font-semibold text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300">
                FAQ
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-sw-text sm:text-3xl">
                Frequently asked questions
              </h2>
              <p className="text-base leading-relaxed text-sw-muted">
                Everything you need to know about tracking INR expenses, monthly budgets, recurring
                bills, and shared couple trips.
              </p>
              <Link
                to="/register"
                className="mt-1 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-violet-600 transition-colors hover:text-violet-500 dark:text-violet-400 dark:hover:text-violet-300"
              >
                <span>Still have questions? Get started free</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-7">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={faq.question}
                    className={`sw-card flex flex-col rounded-2xl transition-all duration-200 ${
                      isOpen
                        ? 'border-violet-400/50 shadow-[0_14px_34px_-14px_rgba(109,40,217,0.28)]'
                        : 'hover:border-violet-400/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 p-5 text-left"
                    >
                      <span className="text-sm font-semibold text-sw-text sm:text-base">
                        {faq.question}
                      </span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                          isOpen
                            ? 'bg-violet-600 text-white dark:bg-violet-500'
                            : 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300'
                        }`}
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5">
                        <p className="border-t border-sw-border/60 pt-3 text-sm leading-relaxed text-sw-muted">
                          {faq.answer}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Final CTA Banner */}
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-gradient-to-r from-violet-700 via-purple-700 to-violet-600 p-8 text-white shadow-xl shadow-violet-700/25 md:flex-row md:items-center">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Ready to master every rupee together?
              </h2>
              <p className="text-sm text-violet-100 sm:text-base">
                Start tracking your INR expenses, monthly budgets, and next shared trip in under a
                minute.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-violet-700 transition-transform hover:scale-[1.02]"
              >
                <span>Start Tracking Free</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 7. Minimal Footer */}
      <PublicFooter />
    </div>
  );
}
