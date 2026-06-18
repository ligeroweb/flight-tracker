import { NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth.service';
import { getAuthCookie, internalErrorResponse } from '@/lib/api-helpers';

export async function GET() {
  try {
    const token = await getAuthCookie();

    if (!token) {
      return NextResponse.json({ user: null });
    }

    const user = await AuthService.getViewer(token);

    if (!user) {
      return NextResponse.json({ user: null });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isAnonymous: user.isAnonymous,
      },
    });
  } catch (error) {
    return internalErrorResponse('Me error', error);
  }
}
