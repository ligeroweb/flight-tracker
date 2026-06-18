import { NextResponse } from 'next/server';
import { AuthService, OAuthPayload } from '@/lib/auth.service';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { provider, providerAccountId, email, name, image, accessToken, refreshToken } = body;

    // Validate essential OAuth fields
    if (!provider || !providerAccountId) {
      return NextResponse.json(
        { error: 'Provider and providerAccountId are required' },
        { status: 400 }
      );
    }

    if (provider !== 'google' && provider !== 'facebook') {
      return NextResponse.json(
        { error: 'Unsupported provider' },
        { status: 400 }
      );
    }

    if (!accessToken) {
      return NextResponse.json(
        { error: 'accessToken is required for OAuth verification' },
        { status: 400 }
      );
    }

    // TODO: Verify the accessToken with the provider before trusting providerAccountId.
    // Without server-side verification, a client can spoof any providerAccountId.
    // Google:  const ticket = await client.verifyIdToken({ idToken: accessToken, audience: CLIENT_ID });
    // Facebook: fetch(`https://graph.facebook.com/me?access_token=${accessToken}`)

    const payload: OAuthPayload = {
      provider,
      providerAccountId,
      email,
      name,
      image,
      accessToken,
      refreshToken,
    };

    const { user, token } = await AuthService.authenticateOAuth(payload);

    (await cookies()).set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 1 week
      path: '/',
    });

    return NextResponse.json({
      success: true,
      message: 'OAuth user authenticated successfully',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isAnonymous: user.isAnonymous,
      },
    });
  } catch (error) {
    console.error('OAuth auth error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
