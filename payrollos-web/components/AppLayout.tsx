'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Clock, DollarSign, TrendingUp, Shield,
  FileSpreadsheet, Bot, Menu, X, History, BookOpen, Rocket, Download, HelpCircle, BarChart3, Play
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CurrencyDropdown } from '@/lib/currency';
import { UserButton, useUser } from '@clerk/nextjs';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/timesheets', label: 'Timesheets', icon: Clock },
  { href: '/payroll', label: 'Payroll', icon: DollarSign },
  { href: '/ledger', label: 'General Ledger', icon: BookOpen },
  { href: '/ap', label: 'Accounts Payable', icon: TrendingUp },
  { href: '/ar', label: 'Accounts Receivable', icon: Shield },
  { href: '/reconciliation', label: 'Reconciliation', icon: BarChart3 },
  { href: '/reports', label: 'Reports', icon: FileSpreadsheet },
  { href: '/my-work', label: 'My Work', icon: History },
  { href: '/app-tour', label: '▶ App Demo Tour', icon: Play },
  { href: '/how-to-use', label: 'How to Use', icon: HelpCircle },
];

const TRIAL_DAYS = 7;

function getDaysLeft(trialStart: Date) {
  const end = new Date(trialStart);
  end.setDate(end.getDate() + TRIAL_DAYS);
  const diff = Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [trialDismissed, setTrialDismissed] = useState(false);
  const [daysLeft, setDaysLeft] = useState(7);
  const [canInstall, setCanInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const dismissed = localStorage.getItem('trial-banner-dismissed');
    if (dismissed) setTrialDismissed(true);

    if (user?.createdAt) {
      setDaysLeft(getDaysLeft(new Date(user.createdAt)));
    }

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstall(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [user]);

  // Check trial/plan status from DB and redirect if expired
  useEffect(() => {
    if (!user) return;
    fetch('/api/user/plan')
      .then(r => r.json())
      .then(data => {
        if (data.trialExpired) router.push('/trial-expired');
        if (data.daysLeft !== undefined) setDaysLeft(data.daysLeft);
      })
      .catch(() => {});
  }, [user, router]);

  const dismissTrial = () => {
    setTrialDismissed(true);
    localStorage.setItem('trial-banner-dismissed', '1');
  };

  const installApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setCanInstall(false);
    }
  };

  const showTrialBanner = !trialDismissed && daysLeft > 0;

  return (
    <div className="flex h-screen" style={{ background: '#0a1f38' }}>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar — Deepest Ink */}
      <aside className={`fixed lg:relative inset-y-0 left-0 z-50 w-64 flex flex-col transition-transform duration-200 ease-in-out ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`} style={{ background: '#061324', borderRight: '1px solid #1a4b8a' }}>
        {/* Logo */}
        <div className="px-5 py-4" style={{ borderBottom: '1px solid #1a4b8a' }}>
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="rounded-lg p-1.5" style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)' }}>
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white leading-tight">PayrollOS</h1>
                <p className="text-[10px]" style={{ color: '#a3b7d7' }}>AI Automation</p>
              </div>
            </Link>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 rounded" style={{ background: '#0f2b4c' }}>
              <X className="w-4 h-4" style={{ color: '#a3b7d7' }} />
            </button>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {NAV_ITEMS.map(item => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
                style={isActive ? { background: '#1a4b8a', color: '#ffffff' } : { color: '#a3b7d7' }}
                onMouseEnter={(e) => { if (!isActive) { e.currentTarget.style.background = '#0f2b4c'; e.currentTarget.style.color = '#ffffff'; } }}
                onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#a3b7d7'; } }}
              >
                <item.icon className="w-4 h-4" style={{ color: isActive ? '#ffffff' : '#7593c3' }} />
                {item.label}
              </Link>
            );
          })}

          {/* Divider */}
          <div className="my-2" style={{ height: '1px', background: '#1a4b8a' }} />

          {/* Landing / Sales page link */}
          <Link
            href="/landing"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            style={{ color: '#fbbf24' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#0f2b4c'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
          >
            <Rocket className="w-4 h-4" style={{ color: '#fbbf24' }} />
            Buy / Trial Info
          </Link>
        </nav>

        {/* Install App button */}
        {canInstall && (
          <div className="px-3 pb-2">
            <button
              onClick={installApp}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
              style={{ background: '#0f2b4c', border: '1px solid #476faf', color: '#a3b7d7' }}
            >
              <Download className="w-4 h-4" style={{ color: '#476faf' }} />
              Install Desktop App
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="px-4 py-3" style={{ borderTop: '1px solid #1a4b8a' }}>
          <div className="flex items-center gap-2 text-xs" style={{ color: '#7593c3' }}>
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>Online • PKT</span>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0" style={{ background: '#0a1f38' }}>
        {/* Trial Banner */}
        {showTrialBanner && (
          <div className="flex items-center justify-between px-4 py-2.5 text-sm" style={{ background: 'linear-gradient(90deg, #1a4b8a, #0f2b4c)', borderBottom: '1px solid #476faf' }}>
            <div className="flex items-center gap-3">
              <Rocket className="w-4 h-4 text-yellow-400 flex-shrink-0" />
              <span className="text-white font-medium">
                Free Trial — <span className="text-yellow-400 font-bold">{daysLeft} day{daysLeft !== 1 ? 's' : ''} remaining</span>
              </span>
              <span className="hidden sm:inline" style={{ color: '#a3b7d7' }}>
                Upgrade to keep your salary sheets, ledger &amp; reports.
              </span>
              <Link
                href="/landing"
                className="px-3 py-1 rounded-lg text-xs font-bold text-white transition-all"
                style={{ background: '#fbbf24', color: '#0f2b4c' }}
              >
                Upgrade Now
              </Link>
            </div>
            <button onClick={dismissTrial} className="p-1 rounded hover:bg-white/10">
              <X className="w-4 h-4" style={{ color: '#a3b7d7' }} />
            </button>
          </div>
        )}

        {/* Top Bar — Ink Blue */}
        <header className="px-4 py-2.5 flex items-center justify-between" style={{ background: '#0f2b4c', borderBottom: '1px solid #1a4b8a' }}>
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg" style={{ background: '#153d70' }}>
              <Menu className="w-5 h-5 text-white" />
            </button>
            <h2 className="text-sm font-semibold text-white">
              {NAV_ITEMS.find(i => i.href === pathname)?.label || 'PayrollOS'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs" style={{ color: '#a3b7d7' }}>
              {new Date().toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi', weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
            <CurrencyDropdown />
            <UserButton />
          </div>
        </header>

        {/* Content — Full Ink Blue Background */}
        <main className="flex-1 overflow-y-auto" style={{ background: '#0a1f38' }}>
          {children}
        </main>
      </div>
    </div>
  );
}
