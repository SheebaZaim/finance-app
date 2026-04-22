'use client';
import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { CheckCircle, XCircle, RefreshCw } from 'lucide-react';

const ADMIN_EMAIL = 'sheeba.zaim@gmail.com';
const TRIAL_DAYS = 7;

type UserRow = {
  clerkId: string;
  email: string;
  plan: string;
  trialStartedAt: string;
  createdAt: string;
};

const PLAN_LABELS: Record<string, { label: string; color: string }> = {
  trial:      { label: 'Trial',      color: '#f59e0b' },
  paid:       { label: 'Paid',       color: '#10b981' },
  enterprise: { label: 'Enterprise', color: '#8b5cf6' },
};

function daysLeft(trialStartedAt: string) {
  const ends = new Date(new Date(trialStartedAt).getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
  return Math.ceil((ends.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export default function AdminPage() {
  const { user, isLoaded } = useUser();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const isAdmin = user?.primaryEmailAddress?.emailAddress === ADMIN_EMAIL;

  const loadUsers = async () => {
    setLoading(true);
    const res = await fetch('/api/admin/users');
    if (res.ok) setUsers(await res.json());
    setLoading(false);
  };

  useEffect(() => { if (isAdmin) loadUsers(); }, [isAdmin]);

  const upgradePlan = async (clerkId: string, plan: string) => {
    setUpdating(clerkId);
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clerkId, plan }),
    });
    if (res.ok) {
      setMessage('Plan updated successfully');
      await loadUsers();
      setTimeout(() => setMessage(''), 3000);
    }
    setUpdating(null);
  };

  if (!isLoaded) return null;

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a1f38' }}>
        <div className="text-center rounded-2xl p-8" style={{ background: '#0f2b4c', border: '1px solid #1a4b8a' }}>
          <XCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <p className="text-white font-bold text-lg">Access Denied</p>
          <p style={{ color: '#a3b7d7' }} className="text-sm mt-1">This page is for administrators only.</p>
        </div>
      </div>
    );
  }

  const card = { background: '#0f2b4c', border: '1px solid #1a4b8a', borderRadius: 12 };

  return (
    <div style={{ background: '#0a1f38', minHeight: '100vh', padding: '32px 16px' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
            <p style={{ color: '#a3b7d7', fontSize: 13 }}>Manage user subscription plans</p>
          </div>
          <button onClick={loadUsers} style={{ ...card, padding: '8px 16px', cursor: 'pointer', color: '#a3b7d7', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, border: '1px solid #1a4b8a' }}>
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {message && (
          <div className="mb-4 flex items-center gap-2 px-4 py-3 rounded-lg" style={{ background: '#0d3320', border: '1px solid #10b981', color: '#10b981' }}>
            <CheckCircle className="w-4 h-4" /> {message}
          </div>
        )}

        <div style={card}>
          {loading ? (
            <div className="text-center py-12" style={{ color: '#a3b7d7' }}>Loading users...</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1a4b8a' }}>
                  {['Email', 'Plan', 'Trial Status', 'Joined', 'Change Plan'].map(h => (
                    <th key={h} style={{ padding: '12px 16px', textAlign: 'left', color: '#a3b7d7', fontSize: 12, fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const left = daysLeft(u.trialStartedAt);
                  const expired = u.plan === 'trial' && left <= 0;
                  const planInfo = PLAN_LABELS[u.plan] ?? { label: u.plan, color: '#a3b7d7' };
                  return (
                    <tr key={u.clerkId} style={{ borderBottom: '1px solid #0f2b4c' }}>
                      <td style={{ padding: '12px 16px', color: 'white', fontSize: 13 }}>{u.email}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ background: '#061324', border: `1px solid ${planInfo.color}`, color: planInfo.color, borderRadius: 6, padding: '2px 10px', fontSize: 12, fontWeight: 600 }}>
                          {planInfo.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 12 }}>
                        {u.plan !== 'trial' ? (
                          <span style={{ color: '#10b981' }}>Active</span>
                        ) : expired ? (
                          <span style={{ color: '#f87171' }}>Expired</span>
                        ) : (
                          <span style={{ color: '#f59e0b' }}>{left} day{left !== 1 ? 's' : ''} left</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#7593c3', fontSize: 12 }}>
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {['trial', 'paid', 'enterprise'].filter(p => p !== u.plan).map(p => (
                            <button
                              key={p}
                              disabled={updating === u.clerkId}
                              onClick={() => upgradePlan(u.clerkId, p)}
                              style={{
                                background: p === 'paid' ? '#0d3320' : p === 'enterprise' ? '#2d1a5c' : '#3d2700',
                                border: `1px solid ${PLAN_LABELS[p].color}`,
                                color: PLAN_LABELS[p].color,
                                borderRadius: 6, padding: '4px 10px', fontSize: 11, fontWeight: 600,
                                cursor: 'pointer', opacity: updating === u.clerkId ? 0.5 : 1,
                              }}
                            >
                              → {PLAN_LABELS[p].label}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <p className="mt-4 text-xs text-center" style={{ color: '#7593c3' }}>
          After a user pays, click the plan button to activate their account.
        </p>
      </div>
    </div>
  );
}
