import { NextResponse } from 'next/server';
import { AuthService, OAuthPayload } from '@/lib/auth.service';
import {
  setAuthCookie,
  internalErrorResponse,
  badRequestResponse,
  isSupportedProvider,
} from '@/lib/api-helpers';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { provider, providerAccountId, email, name, image, accessToken, refreshToken } = body;

    // Validate essential OAuth fields
    if (!provider || !providerAccountId) {
      return badRequestResponse('Provider and providerAccountId are required');
    }

    if (!isSupportedProvider(provider)) {
      return badRequestResponse('Unsupported provider');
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

    const { user, token } = await AuthService.authenticateOAuth(payload);

    await setAuthCookie(token);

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
    return internalErrorResponse('OAuth auth error', error);
  }
}
