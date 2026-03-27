import { NextRequest, NextResponse } from 'next/server';
import { getAccount } from '@/lib/email-config';
import { sendEmail } from '@/lib/smtp';
import { saveToSentFolder } from '@/lib/imap';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    const accountId = formData.get('account') as string;
    const to = formData.get('to') as string;
    const subject = formData.get('subject') as string;
    const emailBody = formData.get('body') as string;
    const cc = formData.get('cc') as string;
    const bcc = formData.get('bcc') as string;

    const attachmentFiles = formData.getAll('attachments') as File[];
    
    if (!to || !subject) {
      return NextResponse.json({ success: false, error: 'To and Subject are required' }, { status: 400 });
    }

    const account = getAccount(parseInt(accountId || '1'));
    if (!account) {
      return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
    }

    const attachments = await Promise.all(attachmentFiles.map(async file => ({
      filename: file.name,
      content: Buffer.from(await file.arrayBuffer())
    })));

    const result = await sendEmail(account, to, subject, emailBody || '', cc, bcc, attachments);
    
    // Save to IMAP sent folder
    await saveToSentFolder(account, result.rawMessage);
    
    return NextResponse.json({ success: true, data: { messageId: result.messageId } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to send email';
    console.error('SMTP send error:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
