'use client';
import { SignUp } from '@clerk/nextjs';

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a1f38' }}>
      <div className="w-full max-w-md">
        <div className="mb-3 px-1 text-sm rounded-lg p-3" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a', color: '#a3b7d7' }}>
          <strong style={{ color: '#7eb3ff' }}>Password tip:</strong> Use a unique password you have not used on any other site. Include uppercase, lowercase, numbers, and symbols.
        </div>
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
