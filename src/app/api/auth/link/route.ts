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
      return badRequestResponse('anonymousUserId, provider, and providerAccountId are required');
    }

    if (!isSupportedProvider(provider)) {
      return badRequestResponse('Unsupported provider');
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

    await setAuthCookie(token);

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
    if (error instanceof Error && (error.message.includes('not an anonymous user') || error.message.includes('already linked'))) {
      return badRequestResponse(error.message);
    }

    return internalErrorResponse('Account link error', error);
  }
}
