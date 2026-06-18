import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

/**
 * Standard cookie options for auth tokens.
 */
const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

/**
 * Sets the auth token cookie with standard options.
 */
export async function setAuthCookie(token: string, maxAge = 60 * 60 * 24 * 7) {
  (await cookies()).set('token', token, {
    ...AUTH_COOKIE_OPTIONS,
    maxAge,
  });
}

/**
 * Clears the auth token cookie.
 */
export async function clearAuthCookie() {
  (await cookies()).set('token', '', {
    ...AUTH_COOKIE_OPTIONS,
    maxAge: -1,
  });
}

/**
 * Reads the auth token from the cookie jar.
 */
export async function getAuthCookie(): Promise<string | undefined> {
  return (await cookies()).get('token')?.value;
}

/**
 * Returns a standardized 500 error JSON response and logs the error.
 */
export function internalErrorResponse(context: string, error: unknown) {
  console.error(`${context}:`, error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}

/**
 * Returns a 400 bad-request JSON response.
 */
export function badRequestResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

/**
 * Supported OAuth providers.
 */
export const SUPPORTED_PROVIDERS = ['google', 'facebook'] as const;
export type SupportedProvider = (typeof SUPPORTED_PROVIDERS)[number];

/**
 * Validates that the given provider string is a supported OAuth provider.
 */
export function isSupportedProvider(provider: string): provider is SupportedProvider {
  return SUPPORTED_PROVIDERS.includes(provider as SupportedProvider);
}
