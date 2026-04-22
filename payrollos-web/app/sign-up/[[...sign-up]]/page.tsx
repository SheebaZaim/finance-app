'use client';
import { SignUp } from '@clerk/nextjs';
import { useState } from 'react';

function PasswordGuide() {
  const [show, setShow] = useState(false);

  return (
    <div className="mb-3 text-sm rounded-lg p-3" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a', color: '#a3b7d7' }}>
      <div className="flex items-center justify-between">
        <strong style={{ color: '#7eb3ff' }}>How to create a strong password</strong>
        <button
          onClick={() => setShow(!show)}
          style={{ color: '#7eb3ff', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px' }}
        >
          {show ? 'Hide' : 'Show guide'}
        </button>
      </div>

      {show && (
        <div className="mt-3 space-y-2">
          <p style={{ color: '#a3b7d7' }}>Your password must meet these rules:</p>
          <ul className="mt-2 space-y-1" style={{ paddingLeft: '16px', listStyleType: 'disc' }}>
            <li>At least <strong style={{ color: 'white' }}>8 characters</strong> long</li>
            <li>At least <strong style={{ color: 'white' }}>1 uppercase</strong> letter (A–Z)</li>
            <li>At least <strong style={{ color: 'white' }}>1 lowercase</strong> letter (a–z)</li>
            <li>At least <strong style={{ color: 'white' }}>1 number</strong> (0–9)</li>
            <li>At least <strong style={{ color: 'white' }}>1 symbol</strong> like ! @ # $ % &</li>
            <li><strong style={{ color: 'white' }}>Never used</strong> on any other website</li>
          </ul>

          <div className="mt-3 p-2 rounded" style={{ background: '#061324', border: '1px solid #1a4b8a' }}>
            <p style={{ color: '#7eb3ff', fontSize: '11px', marginBottom: '4px' }}>Example strong passwords:</p>
            <p style={{ color: '#e2e8f0', fontFamily: 'monospace' }}>Finance@2024#Me</p>
            <p style={{ color: '#e2e8f0', fontFamily: 'monospace' }}>MyApp$9Secure!</p>
          </div>

          <p className="mt-2" style={{ color: '#7eb3ff', fontSize: '11px' }}>
            Tip: Think of 2 words + a number + symbols. E.g. <span style={{ fontFamily: 'monospace' }}>Blue$Sky99!</span>
          </p>
        </div>
      )}
    </div>
  );
}

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a1f38' }}>
      <div className="w-full max-w-md">
        <PasswordGuide />
        <SignUp
          appearance={{
            elements: {
              rootBox: 'mx-auto',
              card: 'bg-[#0f2b4c] border border-[#1a4b8a] shadow-xl',
              headerTitle: 'text-white',
              headerSubtitle: 'text-[#a3b7d7]',
              formFieldLabel: 'text-[#a3b7d7]',
              formFieldInput: 'bg-[#061324] border-[#1a4b8a] text-white',
              footerActionLink: 'text-[#3b82f6]',
              formButtonPrimary: 'bg-[#1a4b8a] hover:bg-[#476faf]',
            },
          }}
        />
      </div>
    </div>
  );
}
