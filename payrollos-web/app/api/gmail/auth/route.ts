import { NextRequest, NextResponse } from 'next/server';

const SCOPES = 'https://www.googleapis.com/auth/gmail.send';

export async function GET(req: NextRequest) {
  const { searchParams, host, protocol } = new URL(req.url);
  const to = searchParams.get('to') || '';
  const subject = searchParams.get('subject') || '';
  const body = searchParams.get('body') || '';

  if (!to) return NextResponse.json({ error: 'Missing recipient email' }, { status: 400 });

  const redirectUri = `${protocol}//${host}/api/gmail/callback`;
  const stateData = Buffer.from(JSON.stringify({ to, subject, body })).toString('base64');

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID!);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', SCOPES);
  authUrl.searchParams.set('access_type', 'online');
  authUrl.searchParams.set('state', stateData);
  authUrl.searchParams.set('prompt', 'consent');

  return NextResponse.redirect(authUrl.toString());
}
