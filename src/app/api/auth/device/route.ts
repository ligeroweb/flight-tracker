import { NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth.service';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { deviceId } = body;

    if (!deviceId || typeof deviceId !== 'string') {
      return NextResponse.json({ error: 'Device ID is required' }, { status: 400 });
    }

    const { user, token } = await AuthService.authenticateDevice(deviceId);

    (await cookies()).set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 1 week
      path: '/',
    });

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
    console.error('Device auth error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
