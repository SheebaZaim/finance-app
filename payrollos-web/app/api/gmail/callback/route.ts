import { NextRequest, NextResponse } from 'next/server';

function buildRawEmail(to: string, subject: string, body: string): string {
  const mime = [
    `To: ${to}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/plain; charset=UTF-8`,
    ``,
    body,
  ].join('\r\n');
  return Buffer.from(mime).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function GET(req: NextRequest) {
  const { searchParams, host, protocol } = new URL(req.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  const base = `${protocol}//${host}`;

  if (error || !code) {
    return NextResponse.redirect(`${base}/email-sent?status=cancelled`);
  }

  try {
    const redirectUri = `${base}/api/gmail/callback`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokens = await tokenRes.json();
    if (!tokens.access_token) {
      return NextResponse.redirect(`${base}/email-sent?status=auth_failed`);
    }

    const { to, subject, body } = JSON.parse(Buffer.from(state!, 'base64').toString());
    const raw = buildRawEmail(to, subject, body);

    const sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });

    if (!sendRes.ok) {
      const err = await sendRes.json().catch(() => ({}));
      console.error('Gmail send failed:', err);
      return NextResponse.redirect(`${base}/email-sent?status=send_failed`);
    }

    return NextResponse.redirect(`${base}/email-sent?status=sent&to=${encodeURIComponent(to)}`);
  } catch (e) {
    console.error('Gmail callback error:', e);
    return NextResponse.redirect(`${base}/email-sent?status=error`);
  }
}
