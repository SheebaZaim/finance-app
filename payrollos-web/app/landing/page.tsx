'use client';

import Link from 'next/link';
import {
  Bot, CheckCircle, DollarSign, BookOpen, FileSpreadsheet, BarChart3,
  Clock, Shield, TrendingUp, Smartphone, Download, MessageCircle,
  ArrowRight, Star, Zap, Users, Building2, GraduationCap, X, Copy, PlayCircle
} from 'lucide-react';
import { useState } from 'react';
import { useUser } from '@clerk/nextjs';

const SUPPORT_EMAIL = 'sheeba.zaim@gmail.com';

// ← Replace this with your YouTube video ID when you have a demo video
// Example: if your URL is https://www.youtube.com/watch?v=abc123, set this to 'abc123'
const DEMO_VIDEO_ID = '';

const FEATURES = [
  {
    icon: DollarSign, color: '#10b981', bg: '#0d3320',
    title: 'Salary Sheets in Seconds',
    desc: 'Upload employee data, auto-calculate Basic → Gross → Net. FBR income tax, EOBI, loans, leave deductions — all handled.',
  },
  {
    icon: BookOpen, color: '#f59e0b', bg: '#3d2700',
    title: 'General Ledger',
    desc: 'Double-entry bookkeeping for every school or office. Record debits/credits, filter by account, export to CSV instantly.',
  },
  {
    icon: TrendingUp, color: '#f97316', bg: '#3d1a00',
    title: 'Accounts Payable',
    desc: 'Track vendor invoices, aging reports, payment priority queue. Never miss a due date again.',
  },
  {
    icon: Shield, color: '#8b5cf6', bg: '#2d1a5c',
    title: 'Accounts Receivable',
    desc: 'Monitor collections, DSO tracking, auto follow-up email templates. Get paid faster.',
  },
  {
    icon: BarChart3, color: '#14b8a6', bg: '#0c2f2d',
    title: 'Bank Reconciliation',
    desc: 'Match bank statements with ledger entries, identify variances, resolve mismatches — minutes not hours.',
  },
  {
    icon: FileSpreadsheet, color: '#6366f1', bg: '#1e1a4c',
    title: 'Excel Reports',
    desc: 'Generate professional Excel files with Pivot Tables, VLOOKUP, SUMIFS. Send to management in one click.',
  },
];

const PLANS = [
  {
    name: 'Trial',
    price: 'FREE',
    period: '7 days',
    highlight: false,
    badge: '',
    features: [
      'All modules unlocked',
      'Salary sheet generation',
      'General ledger',
      'AP / AR management',
      'Excel report exports',
      'AI assistant',
    ],
    cta: 'Start Free Trial',
    href: '/sign-up',
  },
  {
    name: 'School / Office',
    price: 'PKR 2,500',
    period: 'per month',
    highlight: true,
    badge: 'Most Popular',
    features: [
      'Everything in Trial',
      'Unlimited employees',
      'PostgreSQL cloud storage',
      'WhatsApp support',
      'Monthly salary slips (PDF)',
      'Priority feature requests',
    ],
    cta: 'Email Us to Get Payment Details',
    href: '',
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: 'tailored quote',
    highlight: false,
    badge: '',
    features: [
      'Multi-branch support',
      'Custom integrations',
      'On-premise installation',
      'Dedicated support',
      'Staff training session',
      'SLA guarantee',
    ],
    cta: 'Email Us for a Quote',
    href: '',
  },
];

const TESTIMONIALS = [
  { name: 'Accounts Officer', org: 'Beacon House School System', text: 'Salary sheets that used to take 2 days now take 20 minutes. The ledger module replaced our old Excel chaos completely.' },
  { name: 'Admin Manager', org: 'Private Manufacturing Company', text: 'AP aging reports save us every month. We caught duplicate invoices worth PKR 80,000 in the first week.' },
  { name: 'Principal', org: 'City Grammar School', text: 'Even our non-tech accountant uses it easily. The trial convinced us in 3 days — we bought immediately.' },
];

function CopyEmailButton({ label, style, className }: { label: string; style?: React.CSSProperties; className?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(SUPPORT_EMAIL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <button onClick={handleCopy} style={style} className={className}>
      {copied ? (
        <><CheckCircle className="w-4 h-4" /> Copied!</>
      ) : (
        <><Copy className="w-4 h-4" /> {label}</>
      )}
    </button>
  );
}

export default function LandingPage() {
  const [showContact, setShowContact] = useState(false);
  const { isSignedIn } = useUser();
  const appHref = isSignedIn ? '/' : '/sign-in';

  return (
    <div style={{ background: '#0a1f38', minHeight: '100vh', color: '#ffffff' }}>
      {/* Nav */}
      <nav className="sticky top-0 z-50 flex items-center justify-between px-6 py-3" style={{ background: '#061324', borderBottom: '1px solid #1a4b8a' }}>
        <Link href="/" className="flex items-center gap-2.5">
          <div className="rounded-lg p-1.5" style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)' }}>
            <Bot className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white">PayrollOS</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href={appHref}
            className="hidden sm:inline-flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={{ color: '#a3b7d7', background: '#0f2b4c', border: '1px solid #1a4b8a' }}
          >
            {isSignedIn ? 'Open App' : 'Sign In'}
          </Link>
          <CopyEmailButton
            label="Copy Support Email"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold text-white transition-all cursor-pointer border-0"
            style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)' }}
          />
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 py-16 md:py-24 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm mb-6" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a', color: '#a3b7d7' }}>
          <Zap className="w-4 h-4 text-yellow-400" />
          Built for Pakistani Schools &amp; Offices — FBR &amp; EOBI Ready
        </div>

        <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
          Stop Wasting Hours on<br />
          <span style={{ background: 'linear-gradient(90deg, #3b82f6, #10b981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Payroll &amp; Accounting
          </span>
        </h1>

        <p className="text-lg md:text-xl mb-8 max-w-2xl mx-auto leading-relaxed" style={{ color: '#a3b7d7' }}>
          PayrollOS automates salary sheets, general ledger, AP/AR management, and bank reconciliation.
          Any accountant — school or office — can reduce 80% of manual work from day one.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/sign-up"
            className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-bold text-white transition-all hover:shadow-2xl hover:-translate-y-0.5"
            style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)', border: '1px solid #476faf' }}
          >
            <Zap className="w-5 h-5" />
            Start 7-Day Free Trial
          </Link>
          <CopyEmailButton
            label="Copy Email for Demo"
            className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-medium transition-all hover:-translate-y-0.5 cursor-pointer border-0"
            style={{ background: '#0f2b4c', border: '1px solid #476faf', color: '#a3b7d7' }}
          />
        </div>

        {/* Trust badges */}
        <div className="flex flex-wrap justify-center gap-6 mt-10 text-sm" style={{ color: '#7593c3' }}>
          {[
            { icon: CheckCircle, text: 'No credit card for trial' },
            { icon: Shield, text: 'Your data stays yours' },
            { icon: Download, text: 'Install as desktop app (PWA)' },
            { icon: MessageCircle, text: 'WhatsApp &amp; email support' },
          ].map(b => (
            <div key={b.text} className="flex items-center gap-1.5">
              <b.icon className="w-4 h-4 text-green-400" />
              <span dangerouslySetInnerHTML={{ __html: b.text }} />
            </div>
          ))}
        </div>
      </section>

      {/* Demo Video */}
      <section className="px-6 py-12 max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-white text-center mb-2">See PayrollOS in Action</h2>
        <p className="text-center mb-8" style={{ color: '#7593c3' }}>Watch how easy it is to run payroll and manage accounts</p>
        <div className="rounded-2xl overflow-hidden" style={{ border: '2px solid #1a4b8a', background: '#0f2b4c' }}>
          {DEMO_VIDEO_ID ? (
            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0 }}>
              <iframe
                src={`https://www.youtube.com/embed/${DEMO_VIDEO_ID}`}
                title="PayrollOS Demo"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
              <PlayCircle className="w-16 h-16 mb-4" style={{ color: '#476faf' }} />
              <p className="text-white font-semibold mb-1">Demo Video Coming Soon</p>
              <p className="text-sm" style={{ color: '#7593c3' }}>Record a walkthrough of the app and paste your YouTube link to show it here.</p>
            </div>
          )}
        </div>
      </section>

      {/* Who it's for */}
      <section className="px-6 py-12 max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-white text-center mb-8">Who Uses PayrollOS?</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: GraduationCap, color: '#3b82f6', title: 'Schools & Academies', desc: 'Staff salaries, teacher allowances, EOBI deposits, monthly salary slips — automated.' },
            { icon: Building2, color: '#10b981', title: 'Offices & Companies', desc: 'Full payroll register, department-wise reports, vendor invoices, bank reconciliation.' },
            { icon: Users, color: '#8b5cf6', title: 'Accountants & Bookkeepers', desc: 'Handle multiple clients. Replace Excel chaos with a real double-entry ledger system.' },
          ].map(item => (
            <div key={item.title} className="rounded-xl p-6 text-center" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4" style={{ background: '#153d70' }}>
                <item.icon className="w-6 h-6" style={{ color: item.color }} />
              </div>
              <h3 className="font-bold text-white mb-2">{item.title}</h3>
              <p className="text-sm" style={{ color: '#7593c3' }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-12 max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-white text-center mb-2">Everything an Accountant Needs</h2>
        <p className="text-center mb-10" style={{ color: '#7593c3' }}>One app replaces spreadsheets, separate tools, and manual calculations</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map(f => (
            <div key={f.title} className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-4" style={{ background: f.bg }}>
                <f.icon className="w-5 h-5" style={{ color: f.color }} />
              </div>
              <h3 className="font-bold text-white mb-1.5">{f.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: '#7593c3' }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Install as Desktop App */}
      <section className="px-6 py-12 max-w-5xl mx-auto">
        <div className="rounded-2xl p-8 flex flex-col md:flex-row items-center gap-8" style={{ background: 'linear-gradient(135deg, #0f2b4c, #153d70)', border: '1px solid #476faf' }}>
          <div className="flex-shrink-0">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: '#1a4b8a' }}>
              <Smartphone className="w-8 h-8 text-white" />
            </div>
          </div>
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-2xl font-bold text-white mb-2">Install on Your PC or Phone</h2>
            <p className="mb-4" style={{ color: '#a3b7d7' }}>
              PayrollOS is a Progressive Web App (PWA). Click "Install" in your browser to add it to your desktop or home screen —
              works offline, no app store needed, updates automatically.
            </p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              <Link
                href={appHref}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all"
                style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)', border: '1px solid #476faf' }}
              >
                <Download className="w-4 h-4" />
                {isSignedIn ? 'Open App' : 'Get Started Free'}
              </Link>
              <div className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm" style={{ background: '#0a1f38', border: '1px solid #1a4b8a', color: '#a3b7d7' }}>
                <CheckCircle className="w-4 h-4 text-green-400" />
                Works on Windows, Mac, Android, iOS
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="px-6 py-12 max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-white text-center mb-8">What Accountants Say</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TESTIMONIALS.map(t => (
            <div key={t.name} className="rounded-xl p-5" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
              <div className="flex gap-1 mb-3">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />)}
              </div>
              <p className="text-sm leading-relaxed mb-4" style={{ color: '#a3b7d7' }}>"{t.text}"</p>
              <div>
                <p className="text-sm font-semibold text-white">{t.name}</p>
                <p className="text-xs" style={{ color: '#7593c3' }}>{t.org}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="px-6 py-12 max-w-5xl mx-auto" id="pricing">
        <h2 className="text-2xl font-bold text-white text-center mb-2">Simple, Transparent Pricing</h2>
        <p className="text-center mb-10" style={{ color: '#7593c3' }}>Start free — upgrade when you're ready</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map(plan => (
            <div
              key={plan.name}
              className="rounded-2xl p-6 flex flex-col"
              style={{
                background: plan.highlight ? 'linear-gradient(135deg, #0f2b4c, #1a4b8a)' : '#0f2b4c',
                border: plan.highlight ? '2px solid #476faf' : '1px solid #1a4b8a',
              }}
            >
              {plan.badge && (
                <div className="inline-flex self-start mb-3 px-3 py-1 rounded-full text-xs font-bold" style={{ background: '#fbbf24', color: '#0f2b4c' }}>
                  {plan.badge}
                </div>
              )}
              <h3 className="text-lg font-bold text-white">{plan.name}</h3>
              <div className="mt-3 mb-5">
                <span className="text-3xl font-bold text-white">{plan.price}</span>
                <span className="text-sm ml-1" style={{ color: '#7593c3' }}>/ {plan.period}</span>
              </div>
              <ul className="space-y-2 flex-1 mb-6">
                {plan.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm" style={{ color: '#a3b7d7' }}>
                    <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              {plan.href === '' ? (
                <CopyEmailButton
                  label={plan.cta}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all hover:shadow-lg cursor-pointer border-0 w-full"
                  style={plan.highlight
                    ? { background: 'linear-gradient(135deg, #3b82f6, #10b981)', color: '#ffffff' }
                    : { background: '#153d70', border: '1px solid #476faf', color: '#a3b7d7' }}
                />
              ) : (
                <Link
                  href={plan.href}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all hover:shadow-lg"
                  style={plan.highlight
                    ? { background: 'linear-gradient(135deg, #3b82f6, #10b981)', color: '#ffffff' }
                    : { background: '#153d70', border: '1px solid #476faf', color: '#a3b7d7' }}
                >
                  {plan.cta}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Contact / Support */}
      <section className="px-6 py-12 max-w-3xl mx-auto text-center">
        <div className="rounded-2xl p-8" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <MessageCircle className="w-10 h-10 mx-auto mb-4" style={{ color: '#3b82f6' }} />
          <h2 className="text-2xl font-bold text-white mb-2">Need Help or Want to Buy?</h2>
          <p className="mb-6" style={{ color: '#a3b7d7' }}>
            Email us to get started. We will reply with onboarding steps and payment details privately — your information stays safe.
          </p>
          <div className="mb-4 px-4 py-2 rounded-lg inline-block" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
            <span style={{ color: '#a3b7d7', fontSize: 14 }}>📧 </span>
            <span style={{ color: 'white', fontFamily: 'monospace', fontSize: 15 }}>{SUPPORT_EMAIL}</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <CopyEmailButton
              label="Copy Email Address"
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white transition-all hover:shadow-lg cursor-pointer border-0"
              style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)', border: '1px solid #476faf' }}
            />
            <Link
              href={appHref}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-medium transition-all"
              style={{ background: '#153d70', border: '1px solid #1a4b8a', color: '#a3b7d7' }}
            >
              {isSignedIn ? 'Open App Now' : 'Sign In to App'}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-6 text-center" style={{ borderTop: '1px solid #1a4b8a', color: '#7593c3' }}>
        <p className="text-sm">
          © 2026 PayrollOS — AI-Powered Payroll &amp; Accounting Automation for Pakistani Schools &amp; Offices
        </p>
        <p className="text-xs mt-1">
          FBR Tax Compliant · EOBI Ready · PKR &amp; Multi-Currency · PWA — Install on Any Device
        </p>
      </footer>
    </div>
  );
}
