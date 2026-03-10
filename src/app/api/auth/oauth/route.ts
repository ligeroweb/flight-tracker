import { NextResponse } from 'next/server';
import { AuthService, OAuthPayload } from '@/lib/auth.service';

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

    // Usually, you should verify the accessToken or idToken with the provider here.
    // Example (Google):
    // const ticket = await client.verifyIdToken({ idToken: accessToken, audience: CLIENT_ID });
    // This is crucial for security to prevent spoofing providerAccountId.

    const payload: OAuthPayload = {
      provider,
      providerAccountId,
      email,
      name,
      image,
      accessToken,
      refreshToken,
    };

    const user = await AuthService.authenticateOAuth(payload);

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
