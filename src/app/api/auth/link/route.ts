import { NextResponse } from 'next/server';
import { AuthService, OAuthPayload } from '@/lib/auth.service';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { 
      anonymousUserId, 
      provider, 
      providerAccountId, 
      email, 
      name, 
      image, 
      accessToken, 
      refreshToken 
    } = body;

    if (!anonymousUserId || !provider || !providerAccountId) {
      return NextResponse.json(
        { error: 'anonymousUserId, provider, and providerAccountId are required' },
        { status: 400 }
      );
    }

    if (provider !== 'google' && provider !== 'facebook') {
      return NextResponse.json(
        { error: 'Unsupported provider' },
        { status: 400 }
      );
    }

    // Security best practice: Verify token here with provider!
    // Never trust the client-provided providerAccountId blindly.

    const payload: OAuthPayload = {
      provider,
      providerAccountId,
      email,
      name,
      image,
      accessToken,
      refreshToken,
    };

    const { user, token } = await AuthService.linkAnonymousAccountToOAuth(anonymousUserId, payload);

    (await cookies()).set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 1 week
      path: '/',
    });

    return NextResponse.json({
      success: true,
      message: 'Anonymous account successfully linked to OAuth provider',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isAnonymous: user.isAnonymous, // should now be false
      },
    });
  } catch (error: unknown) {
    console.error('Account link error:', error);
    // Determine if it is a known error vs internal 500
    if (error instanceof Error && (error.message.includes('not an anonymous user') || error.message.includes('already linked'))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
