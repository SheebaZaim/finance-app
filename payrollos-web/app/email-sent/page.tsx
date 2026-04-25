'use client';

import { useSearchParams } from 'next/navigation';
import { CheckCircle, XCircle, Mail } from 'lucide-react';
import { Suspense } from 'react';

function EmailSentContent() {
  const params = useSearchParams();
  const status = params.get('status');
  const to = params.get('to');

  const isSuccess = status === 'sent';

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a1f38' }}>
      <div className="rounded-2xl p-10 max-w-md w-full text-center" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
        <div className="flex justify-center mb-5">
          {isSuccess
            ? <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: '#0d3320' }}>
                <CheckCircle className="w-9 h-9 text-green-400" />
              </div>
            : <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: '#3d0f0f' }}>
                <XCircle className="w-9 h-9 text-red-400" />
              </div>
          }
        </div>

        <h1 className="text-xl font-bold text-white mb-2">
          {isSuccess ? 'Email Sent!' : 'Could Not Send Email'}
        </h1>

        <p className="text-sm mb-6" style={{ color: '#a3b7d7' }}>
          {isSuccess && to
            ? <>Reminder sent to <span className="text-white font-medium">{to}</span> via your Gmail account.</>
            : status === 'cancelled'
            ? 'You cancelled the Gmail authorisation.'
            : status === 'auth_failed'
            ? 'Google authorisation failed. Please try again.'
            : 'Something went wrong while sending the email. Please try again.'}
        </p>

        <div className="flex items-center justify-center gap-2 mb-6">
          <Mail className="w-4 h-4" style={{ color: '#476faf' }} />
          <span className="text-xs" style={{ color: '#7593c3' }}>Sent via Gmail API — PayrollOS</span>
        </div>

        <button
          onClick={() => window.close()}
          className="px-6 py-2.5 rounded-xl text-sm font-semibold transition-all"
          style={{ background: '#1a4b8a', color: 'white', border: '1px solid #476faf' }}
        >
          Close this tab
        </button>
      </div>
    </div>
  );
}

export default function EmailSentPage() {
  return (
    <Suspense>
      <EmailSentContent />
    </Suspense>
  );
}
