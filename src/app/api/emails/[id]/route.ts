import { NextRequest, NextResponse } from 'next/server';
import { getAccount } from '@/lib/email-config';
import { fetchEmailById, deleteEmail, markEmailSeen } from '@/lib/imap';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const searchParams = request.nextUrl.searchParams;
  const accountId = parseInt(searchParams.get('account') || '1');
  const folder = searchParams.get('folder') || 'inbox';
  const markAsSeenParam = searchParams.get('markAsSeen');
  const markAsSeen = markAsSeenParam === 'false' ? false : true;
  const uid = parseInt(id);

  const account = getAccount(accountId);
  if (!account) {
    return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
  }

  try {
    const email = await fetchEmailById(account, folder, uid, markAsSeen);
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

export async function PATCH(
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
    const body = await request.json();
    const seen = typeof body.seen === 'boolean' ? body.seen : true;
    const ok = await markEmailSeen(account, folder, uid, seen);
    if (!ok) {
      return NextResponse.json({ success: false, error: 'Failed to update seen status' }, { status: 500 });
    }
    return NextResponse.json({ success: true, seen });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update email status';
    console.error('IMAP patch error:', message);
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
