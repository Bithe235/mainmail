import { NextRequest, NextResponse } from 'next/server';
import { getAccount } from '@/lib/email-config';
import { fetchEmailById, deleteEmail } from '@/lib/imap';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const searchParams = request.nextUrl.searchParams;
  const accountId = parseInt(searchParams.get('account') || '1');
  const folder = searchParams.get('folder') || 'inbox';
  const uid = parseInt(id);

  const account = getAccount(accountId);
  if (!account) {
    return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
  }

  try {
    const email = await fetchEmailById(account, folder, uid);
    if (!email) {
      return NextResponse.json({ success: false, error: 'Email not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: email });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch email';
    console.error('IMAP fetch error:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const searchParams = request.nextUrl.searchParams;
  const accountId = parseInt(searchParams.get('account') || '1');
  const folder = searchParams.get('folder') || 'inbox';
  const uid = parseInt(id);

  const account = getAccount(accountId);
  if (!account) {
    return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
  }

  try {
    await deleteEmail(account, folder, uid);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete email';
    console.error('IMAP delete error:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
