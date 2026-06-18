import { NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth.service';
import { setAuthCookie, internalErrorResponse, badRequestResponse } from '@/lib/api-helpers';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { deviceId } = body;

    if (!deviceId || typeof deviceId !== 'string') {
      return badRequestResponse('Device ID is required');
    }

    const { user, token } = await AuthService.authenticateDevice(deviceId);

    await setAuthCookie(token);

    return NextResponse.json({
      success: true,
      message: 'Anonymous user authenticated successfully',
      user: {
        id: user.id,
        isAnonymous: user.isAnonymous,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    return internalErrorResponse('Device auth error', error);
  }
}
