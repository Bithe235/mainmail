import { NextRequest, NextResponse } from 'next/server';
import { getAccount } from '@/lib/email-config';
import { fetchEmails, markAllEmailsSeen } from '@/lib/imap';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const accountId = parseInt(searchParams.get('account') || '1');
  const folder = searchParams.get('folder') || 'inbox';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');

  const account = getAccount(accountId);
  if (!account) {
    return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
  }

  try {
    const result = await fetchEmails(account, folder, page, limit);
    return NextResponse.json({ success: true, data: result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch emails';
    console.error('IMAP fetch error:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const accountId = parseInt(searchParams.get('account') || '1');
  const folder = searchParams.get('folder') || 'inbox';

  const account = getAccount(accountId);
  if (!account) {
    return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
  }

  try {
    let uids: number[] | undefined;
    try {
      const body = await request.json();
      if (Array.isArray(body?.uids)) {
        uids = body.uids.map(Number).filter((n: number) => !isNaN(n));
      }
    } catch {
      // Body may be empty if marking entire folder
    }

    const success = await markAllEmailsSeen(account, folder, uids);
    if (!success) {
      return NextResponse.json({ success: false, error: 'Failed to mark emails as seen' }, { status: 500 });
    }
    return NextResponse.json({ success: true, message: 'All emails marked as read' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to mark all read';
    console.error('IMAP mark all read error:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
