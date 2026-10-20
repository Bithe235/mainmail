import { NextRequest, NextResponse } from 'next/server';
import { getAccount } from '@/lib/email-config';
import { compileEmailMessage } from '@/lib/smtp';
import { saveDraftToImap, deleteDraftFromImap } from '@/lib/imap';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const accountId = formData.get('account') as string;
    const to = (formData.get('to') as string) || '';
    const subject = (formData.get('subject') as string) || '';
    const body = (formData.get('body') as string) || '';
    const cc = (formData.get('cc') as string) || undefined;
    const bcc = (formData.get('bcc') as string) || undefined;
    const previousUidStr = formData.get('previousUid') as string;
    const previousUid = previousUidStr ? parseInt(previousUidStr) : undefined;

    const attachmentFiles = formData.getAll('attachments') as File[];

    const account = getAccount(parseInt(accountId || '1'));
    if (!account) {
      return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
    }

    const attachments = await Promise.all(
      attachmentFiles.map(async (file) => ({
        filename: file.name,
        content: Buffer.from(await file.arrayBuffer()),
      }))
    );

    const rawMessage = await compileEmailMessage(account, to, subject, body, cc, bcc, attachments);
    const result = await saveDraftToImap(account, rawMessage, previousUid);

    return NextResponse.json({
      success: result.success,
      data: { uid: result.uid },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save draft';
    console.error('Draft save error:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const accountId = parseInt(searchParams.get('account') || '1');
    const uidStr = searchParams.get('uid');

    if (!uidStr) {
      return NextResponse.json({ success: false, error: 'UID is required' }, { status: 400 });
    }

    const account = getAccount(accountId);
    if (!account) {
      return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
    }

    const success = await deleteDraftFromImap(account, parseInt(uidStr));
    return NextResponse.json({ success });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete draft';
    console.error('Draft delete error:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

