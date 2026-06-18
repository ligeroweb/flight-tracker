import { NextResponse } from 'next/server';
import { clearAuthCookie, internalErrorResponse } from '@/lib/api-helpers';

export async function POST() {
  try {
    await clearAuthCookie();

    return NextResponse.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    return internalErrorResponse('Logout error', error);
  }
}
