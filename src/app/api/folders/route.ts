import { NextRequest, NextResponse } from 'next/server';
import { getAccount } from '@/lib/email-config';
import { getFolderCounts } from '@/lib/imap';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const accountId = parseInt(searchParams.get('account') || '1');

  const account = getAccount(accountId);
  if (!account) {
    return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
  }

  try {
    const counts = await getFolderCounts(account);
    return NextResponse.json({ success: true, data: counts });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to get folder counts';
    console.error('IMAP folder error:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
