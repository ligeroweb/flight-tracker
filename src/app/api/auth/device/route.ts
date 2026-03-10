import { NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth.service';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { deviceId } = body;

    if (!deviceId || typeof deviceId !== 'string') {
      return NextResponse.json({ error: 'Device ID is required' }, { status: 400 });
    }

    const user = await AuthService.authenticateDevice(deviceId);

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
