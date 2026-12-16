/**
 * ProductShowcaseSection — strong product reveal (Phase 2).
 *
 * Feature cards enter as a staggered grid, then the dashboard mockup
 * scales in as the "hero artifact": the balance counts up and recent
 * transactions appear row by row. One in-view flag drives everything;
 * animations run once and rest.
 */

import { useEffect } from 'react';
import { Wallet } from 'lucide-react';
import useInView from '../../hooks/useInView';
import { AnimatedCounter } from './MotionPrimitives';
import { useLanguage } from '../../i18n/LanguageContext';

const MP_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const staged = (visible, delay, extraTransform = 'translateY(18px)') => ({
  opacity: visible ? 1 : 0,
  transform: visible ? 'none' : extraTransform,
  transition: visible
    ? `opacity 650ms ${MP_EASE} ${delay}ms, transform 650ms ${MP_EASE} ${delay}ms`
    : 'none',
});

const ICON_PROPS = {
  width: 28,
  height: 28,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const SVG_PROPS = { ...ICON_PROPS, width: 35, height: 28, viewBox: '0 0 30 24' };

function VoiceIcon() {
  return (
    <svg {...SVG_PROPS}>
      <rect x="9" y="2" width="6" height="13" rx="3" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <path d="M12 19v3" />
      <line className="showcase-voice-bar" x1="22" y1="10.5" x2="22" y2="14.5" />
      <line className="showcase-voice-bar" x1="25" y1="7.5" x2="25" y2="17.5" />
      <line className="showcase-voice-bar" x1="28" y1="9.5" x2="28" y2="15.5" />
    </svg>
  );
}

function AnalyticsIcon() {
  return (
    <svg {...ICON_PROPS} strokeWidth={1.8}>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 1.9v1.9" />
      <path d="M12 20.2v1.9" />
      <path d="M1.9 12h1.9" />
      <path d="M20.2 12h1.9" />
      <path className="showcase-analytics-check" d="M7.9 12.3l3 3 5.2-6.3" />
    </svg>
  );
}

function SecurityIcon() {
  return (
    <svg {...ICON_PROPS}>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path className="showcase-lock-shackle" d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function DebtIcon() {
  return (
    <svg {...ICON_PROPS} className="showcase-wallet">
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
    </svg>
  );
}

const FEATURES = [
  {
    Icon: VoiceIcon,
    cardClass: 'showcase-card--voice',
    title: 'Voice-First Input',
    description:
      'Just say "I sold 5 bags of rice for 100k" — no typing, no forms. Our AI understands natural language.',
    color: 'bg-green-100 text-green-600',
    highlight: 'Supports Nigerian English, Pidgin, and market lingo',
  },
  {
    Icon: AnalyticsIcon,
    cardClass: 'showcase-card--analytics',
    title: 'Real-time Analytics',
    description:
      'See your profit, expenses, and trends instantly. Daily, weekly, monthly — your data, your pace.',
    color: 'bg-blue-100 text-blue-600',
    highlight: '7-day trend visualization',
  },
  {
    Icon: SecurityIcon,
    cardClass: 'showcase-card--security',
    title: 'Bank-Grade Security',
    description:
      '256-bit encryption protects your data. Offline-first design means you can record even without internet.',
    color: 'bg-red-100 text-red-500',
    highlight: 'Works offline, syncs when connected',
  },
  {
    Icon: DebtIcon,
    cardClass: 'showcase-card--debt',
    title: 'Smart Debt Management',
    description:
      'Track who owes you and who you owe. Generate polite WhatsApp reminders automatically.',
    color: 'bg-purple-100 text-purple-600',
    highlight: 'WhatsApp reminder integration',
  },
];

function FeatureCard({ feature, index }) {
  const [cardRef, cardInView] = useInView({ threshold: 0.15 });
  const { Icon } = feature;

  return (
    <div
      ref={cardRef}
      data-visible={cardInView ? 'true' : 'false'}
      style={{ '--i': index }}
      className={`showcase-card group rounded-3xl border border-gray-100 bg-[#F9FAFB] p-6 md:p-8 ${feature.cardClass}`}
    >
      {/* Icon */}
      <div
        className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl ${feature.color} transition-transform duration-300 group-hover:rotate-3 group-hover:scale-110`}
      >
        <Icon />
      </div>

      {/* Content */}
      <div className="flex-1">
        <h3 className="mb-4 text-xl font-bold text-gray-900 md:text-2xl">{feature.title}</h3>
        <p className="font-medium leading-relaxed text-gray-600">{feature.description}</p>

        {/* Highlight */}
        <div className="showcase-check mt-4 flex items-start gap-2">
          <svg
            className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#064E3B]"
            fill="currentColor"
            viewBox="0 0 20 20"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
              clipRule="evenodd"
            />
          </svg>
          <span className="text-sm font-semibold text-green-700">{feature.highlight}</span>
        </div>
      </div>

      {/* Decorative element */}
      <div
        className={`mt-6 h-1 w-full rounded-full ${feature.color} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
        aria-hidden="true"
      />
    </div>
  );
}

export default function ProductShowcaseSection() {
  const [sectionRef, sectionInView] = useInView({ threshold: 0.15 });
  const [zoneRef, sectionOnScreen] = useInView({ threshold: 0, once: false });
  const { t } = useLanguage();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !sectionOnScreen) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 768px)');
    if (reduced.matches || !desktop.matches) return undefined;

    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const viewport = window.innerHeight || 1;
      const progress = Math.min(Math.max((viewport - rect.top) / (viewport + rect.height), 0), 1);
      section.style.setProperty('--parallax', `${((0.5 - progress) * 24).toFixed(2)}px`);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
      section.style.removeProperty('--parallax');
    };
  }, [sectionOnScreen, sectionRef]);

  return (
    <section
      ref={sectionRef}
      data-reveal="fade-up"
      className="bg-white py-20 md:py-28 border-t border-gray-200/60"
    >
      <div ref={zoneRef} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        {/* Section header */}
        <div className="mx-auto mb-16 max-w-3xl text-center md:mb-20">
          {/* Eyebrow credential chip. "Built" icon by Icons8 (see footer attribution). */}
          <div className="mb-6 flex justify-center">
            <div
              data-reveal="data-entrance"
              className="group inline-flex items-center gap-3 rounded-full border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/80 py-1.5 pl-1.5 pr-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_30px_-14px_rgba(6,78,59,0.45)] ring-1 ring-white/50"
            >
              <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-emerald-900/10">
                <img
                  src="/icons/built.png"
                  alt=""
                  aria-hidden="true"
                  width="20"
                  height="20"
                  className="h-5 w-5 object-contain transition-transform duration-300 group-hover:scale-110"
                />
              </span>
              <span className="h-4 w-px bg-emerald-900/15" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase leading-none tracking-[0.16em] text-emerald-900">
                Built for African Market Commerce
              </span>
            </div>
          </div>
          <h2
            data-reveal="data-entrance"
            data-reveal-delay="80"
            className="mb-6 text-3xl font-bold tracking-tight text-gray-900 md:text-4xl lg:text-5xl font-['Inter_Tight',sans-serif]"
          >
            Everything Needed to
            <br />
            <span className="text-emerald-800">Master Your Daily Cash Flow</span>
          </h2>
          <p
            data-reveal="data-entrance"
            data-reveal-delay="160"
            className="text-base font-medium text-gray-600 md:text-lg"
          >
            {t('landing_showcase_subtitle') ||
              'Four powerful tools that work together to give you complete control over your finances.'}
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div className="mb-16 grid gap-6 md:grid-cols-2 lg:gap-8">
          {[0, 1].map((column) => (
            <div
              key={column}
              className={`flex flex-col gap-6 lg:gap-8 ${column === 1 ? 'showcase-column--right' : ''}`}
            >
              {FEATURES.slice(column * 2, column * 2 + 2).map((feature, row) => (
                <FeatureCard key={feature.title} feature={feature} index={column * 2 + row} />
              ))}
            </div>
          ))}
        </div>

        {/* Product dashboard mockup — the product reveal */}
        <div
          className="relative overflow-hidden rounded-3xl border border-gray-100 shadow-2xl"
          style={staged(sectionInView, 350, 'translateY(30px) scale(0.97)')}
        >
          {/* Background decorative elements */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-green-50/20 via-transparent to-blue-50/20" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-green-100/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-blue-100/20 blur-3xl" />

          <div className="relative z-10 rounded-2xl bg-white p-4 md:p-6 lg:p-8">
            {/* Mock UI Header */}
            <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src="/stockpile-mark.png"
                  alt="Stockpile mark"
                  className="h-8 w-8 object-contain"
                />
                <div>
                  <p className="text-sm font-bold text-gray-900 font-['Inter_Tight',sans-serif]">
                    Stockpile
                  </p>
                  <p className="text-xs text-gray-500 font-medium">Merchant Live Ledger</p>
                </div>
              </div>
              <div className="flex items-center gap-2" aria-hidden="true">
                <div className="h-6 w-6 rounded-full bg-gray-200" />
                <div className="h-6 w-6 rounded-full bg-gray-200" />
              </div>
            </div>

            {/* Mock Dashboard Content */}
            <div className="mb-6 grid grid-cols-2 gap-4">
              {/* Total Balance — counts up on reveal */}
              <div className="rounded-xl bg-[#064E3B] p-4 text-white">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-green-200">
                  Total Balance
                </p>
                <p className="text-2xl font-extrabold">
                  <AnimatedCounter value={4892500} prefix="₦" />
                </p>
                <p className="mt-1 text-xs text-green-200">+12.4% this month</p>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F9FAFB] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Income
                  </p>
                  <p className="text-sm font-extrabold text-green-600">
                    <AnimatedCounter value={245} prefix="₦" suffix="k" />
                  </p>
                </div>
                <div className="rounded-xl bg-[#F9FAFB] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Expenses
                  </p>
                  <p className="text-sm font-extrabold text-red-500">
                    <AnimatedCounter value={89} prefix="₦" suffix="k" />
                  </p>
                </div>
              </div>
            </div>

            {/* Recent Transactions — rows appear one by one */}
            <div className="space-y-2">
              {[
                {
                  icon: (
                    <svg
                      className="h-4 w-4 text-green-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  ),
                  iconClass: 'bg-green-100',
                  title: 'Sold Garri (5 bags)',
                  meta: 'Today, 2:30 PM',
                  amount: '+₦150,000',
                  amountClass: 'text-green-600',
                },
                {
                  icon: (
                    <svg
                      className="h-4 w-4 text-red-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  ),
                  iconClass: 'bg-red-100',
                  title: 'Transport to Lagos',
                  meta: 'Today, 11:15 AM',
                  amount: '-₦8,500',
                  amountClass: 'text-red-500',
                },
                {
                  icon: <Wallet size={16} className="text-blue-600" />,
                  iconClass: 'bg-blue-100',
                  title: 'Chinedu (Credit Sale)',
                  meta: 'Due: Fri, Mar 13',
                  amount: '₦25,000',
                  amountClass: 'text-blue-600',
                },
              ].map((row, index) => (
                <div
                  key={row.title}
                  className="flex items-center justify-between py-2"
                  style={staged(sectionInView, 600 + index * 140)}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full ${row.iconClass}`}
                    >
                      {row.icon}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{row.title}</p>
                      <p className="text-xs text-gray-500">{row.meta}</p>
                    </div>
                  </div>
                  <p className={`text-sm font-bold ${row.amountClass}`}>{row.amount}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Decorative corner elements */}
          <div
            className="pointer-events-none absolute right-4 top-4 h-16 w-16 rounded-tl-3xl border-l-2 border-t-2 border-green-200"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute bottom-4 left-4 h-16 w-16 rounded-br-3xl border-b-2 border-r-2 border-blue-200"
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
