import { NextRequest, NextResponse } from 'next/server';
import { getAccounts } from '@/lib/email-config';

export async function GET() {
  const accounts = getAccounts().map(a => ({
    id: a.id,
    user: a.user,
    label: a.label,
  }));

  return NextResponse.json({ success: true, data: accounts });
}
