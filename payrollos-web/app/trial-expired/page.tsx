'use client';
import { useState } from 'react';
import { CheckCircle, Copy, Rocket } from 'lucide-react';

const SUPPORT_EMAIL = 'sheeba.zaim@gmail.com';

export default function TrialExpiredPage() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(SUPPORT_EMAIL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#0a1f38' }}>
      <div className="max-w-md w-full text-center rounded-2xl p-8" style={{ background: '#0f2b4c', border: '2px solid #1a4b8a' }}>
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5" style={{ background: '#153d70' }}>
          <Rocket className="w-8 h-8 text-yellow-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Your Free Trial Has Ended</h1>
        <p className="mb-6" style={{ color: '#a3b7d7' }}>
          Your 7-day trial is complete. To keep using PayrollOS — your data, reports, and ledger — upgrade to a paid plan.
        </p>

        <div className="rounded-xl p-4 mb-6" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
          <p className="text-sm font-bold text-white mb-1">School / Office Plan</p>
          <p className="text-2xl font-bold text-white">PKR 2,500 <span className="text-sm font-normal" style={{ color: '#a3b7d7' }}>/month</span></p>
          <ul className="mt-3 space-y-1 text-sm text-left" style={{ color: '#a3b7d7' }}>
            {['All modules unlocked', 'Unlimited employees', 'Cloud data storage', 'Priority support'].map(f => (
              <li key={f} className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm mb-3" style={{ color: '#a3b7d7' }}>
          Email us and we will send you payment details privately:
        </p>
        <p className="font-mono text-white mb-4">{SUPPORT_EMAIL}</p>

        <button
          onClick={handleCopy}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #1a4b8a, #476faf)', border: 'none', cursor: 'pointer' }}
        >
          {copied ? <><CheckCircle className="w-4 h-4" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy Email Address</>}
        </button>

        <p className="mt-4 text-xs" style={{ color: '#7593c3' }}>
          Already paid? Email us and we will activate your account within a few hours.
        </p>
      </div>
    </div>
  );
}
