'use client';
import { useState } from 'react';

const FEATURES = [
  'Payroll processing & timesheets',
  'Accounts Payable & Receivable',
  'General Ledger with real-time entries',
  'Bank reconciliation',
  'Financial reports',
  'AI-powered assistant',
];

const AUDIENCES = [
  'small businesses',
  'freelancers',
  'restaurants',
  'clinics & healthcare',
  'agencies',
  'startups',
  'retail shops',
];

export default function MarketingPage() {
  const [platform, setPlatform] = useState<'linkedin' | 'facebook'>('linkedin');
  const [appName, setAppName] = useState('PayrollOS');
  const [yourName, setYourName] = useState('');
  const [audience, setAudience] = useState('small businesses');
  const [customAudience, setCustomAudience] = useState('');
  const [trialDays, setTrialDays] = useState('7');
  const [appUrl, setAppUrl] = useState('https://finance-app-mu-six.vercel.app');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(FEATURES);
  const [extraHashtags, setExtraHashtags] = useState('');
  const [copied, setCopied] = useState(false);

  const finalAudience = customAudience.trim() || audience;

  const toggleFeature = (f: string) => {
    setSelectedFeatures(prev =>
      prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f]
    );
  };

  const linkedinPost = `Excited to announce **${appName}** — a smart financial management platform built for ${finalAudience}.

Managing payroll, invoices, and accounts shouldn't be complicated. ${appName} brings everything into one clean dashboard:

${selectedFeatures.map(f => `✅ ${f}`).join('\n')}

Every user gets their own secure account with private data — no sharing, no mix-ups.

Try it free for ${trialDays} days — no credit card, no setup fees.
👉 ${appUrl}
${yourName ? `\nBy ${yourName}` : ''}
#Payroll #SmallBusiness #Fintech #SaaS #Accounting${extraHashtags ? ' ' + extraHashtags.split(',').map(t => '#' + t.trim().replace('#', '')).join(' ') : ''}`;

  const facebookPost = `Introducing **${appName}** — your all-in-one business finance tool for ${finalAudience}!

Tired of spreadsheets and messy invoices? ${appName} makes it simple:

${selectedFeatures.slice(0, 4).map(f => `💼 ${f}`).join('\n')}

Sign up FREE — ${trialDays} days trial, no card needed!
🔗 ${appUrl}
${yourName ? `\nBy ${yourName}` : ''}
Tag a friend who needs this!`;

  const post = platform === 'linkedin' ? linkedinPost : facebookPost;

  const handleCopy = () => {
    navigator.clipboard.writeText(post);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cardStyle = { background: '#0f2b4c', border: '1px solid #1a4b8a', borderRadius: 10, padding: 20, marginBottom: 20 };
  const labelStyle = { color: '#a3b7d7', fontSize: 13, marginBottom: 6, display: 'block' as const };
  const inputStyle = { width: '100%', background: '#061324', border: '1px solid #1a4b8a', borderRadius: 6, padding: '8px 12px', color: 'white', fontSize: 14, outline: 'none', boxSizing: 'border-box' as const };
  const selectStyle = { ...inputStyle, cursor: 'pointer' };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 16px' }}>
      <h1 style={{ color: 'white', fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Marketing Posts</h1>
      <p style={{ color: '#a3b7d7', marginBottom: 24, fontSize: 14 }}>Customize and generate LinkedIn or Facebook posts for your app.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* LEFT: Controls */}
        <div>
          {/* Platform */}
          <div style={cardStyle}>
            <label style={labelStyle}>Platform</label>
            <div style={{ display: 'flex', gap: 10 }}>
              {(['linkedin', 'facebook'] as const).map(p => (
                <button key={p} onClick={() => setPlatform(p)} style={{
                  flex: 1, padding: '8px 0', borderRadius: 6, border: '1px solid #1a4b8a', cursor: 'pointer', fontWeight: 600, fontSize: 14,
                  background: platform === p ? '#1a4b8a' : '#061324',
                  color: platform === p ? 'white' : '#a3b7d7',
                }}>
                  {p === 'linkedin' ? 'LinkedIn' : 'Facebook'}
                </button>
              ))}
            </div>
          </div>

          {/* Basic Info */}
          <div style={cardStyle}>
            <label style={labelStyle}>App Name</label>
            <input style={inputStyle} value={appName} onChange={e => setAppName(e.target.value)} placeholder="PayrollOS" />

            <label style={{ ...labelStyle, marginTop: 14 }}>Your Name / Brand (optional)</label>
            <input style={inputStyle} value={yourName} onChange={e => setYourName(e.target.value)} placeholder="e.g. Sheeba Zaim" />

            <label style={{ ...labelStyle, marginTop: 14 }}>App URL</label>
            <input style={inputStyle} value={appUrl} onChange={e => setAppUrl(e.target.value)} />

            <label style={{ ...labelStyle, marginTop: 14 }}>Trial Days</label>
            <input style={{ ...inputStyle, width: 80 }} type="number" value={trialDays} onChange={e => setTrialDays(e.target.value)} />
          </div>

          {/* Audience */}
          <div style={cardStyle}>
            <label style={labelStyle}>Target Audience</label>
            <select style={selectStyle} value={audience} onChange={e => setAudience(e.target.value)}>
              {AUDIENCES.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
            <label style={{ ...labelStyle, marginTop: 12 }}>Or type custom audience</label>
            <input style={inputStyle} value={customAudience} onChange={e => setCustomAudience(e.target.value)} placeholder="e.g. dental clinics" />
          </div>

          {/* Features */}
          <div style={cardStyle}>
            <label style={labelStyle}>Features to highlight</label>
            {FEATURES.map(f => (
              <label key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, cursor: 'pointer', color: '#a3b7d7', fontSize: 13 }}>
                <input type="checkbox" checked={selectedFeatures.includes(f)} onChange={() => toggleFeature(f)}
                  style={{ accentColor: '#1a4b8a', width: 15, height: 15 }} />
                {f}
              </label>
            ))}
          </div>

          {/* Hashtags (LinkedIn only) */}
          {platform === 'linkedin' && (
            <div style={cardStyle}>
              <label style={labelStyle}>Extra Hashtags (comma separated)</label>
              <input style={inputStyle} value={extraHashtags} onChange={e => setExtraHashtags(e.target.value)} placeholder="e.g. Healthcare, Restaurant" />
            </div>
          )}
        </div>

        {/* RIGHT: Preview */}
        <div>
          <div style={{ ...cardStyle, position: 'sticky' as const, top: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span style={{ color: 'white', fontWeight: 600, fontSize: 15 }}>
                {platform === 'linkedin' ? 'LinkedIn' : 'Facebook'} Preview
              </span>
              <button onClick={handleCopy} style={{
                background: copied ? '#166534' : '#1a4b8a', color: 'white', border: 'none', borderRadius: 6,
                padding: '6px 16px', cursor: 'pointer', fontSize: 13, fontWeight: 600,
              }}>
                {copied ? 'Copied!' : 'Copy Post'}
              </button>
            </div>
            <pre style={{
              whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#e2e8f0', fontSize: 13,
              background: '#061324', borderRadius: 8, padding: 16, lineHeight: 1.7,
              border: '1px solid #1a4b8a', minHeight: 300, fontFamily: 'inherit',
            }}>
              {post}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
