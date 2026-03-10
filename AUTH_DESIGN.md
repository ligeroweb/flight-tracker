# Authentication Design Architecture

## Overview
This document outlines the design and implementation of an automatic user creation system supporting both device-bound anonymous authentication and OAuth-based registration. 

## Features
1. **Device-bound Anonymous Authentication**: Automatically creates a user account linked to a specific physical device identifier (hashed for privacy/security).
2. **OAuth-based Registration**: Automatically creates users based on Google and Facebook OAuth payloads.
3. **Collision-Resistant User ID Generation**: Uses UUIDv4 to ensure consistent, collision-resistant unique user IDs across all methods.
4. **Account Linking**: Seamlessly merges an anonymous device-bound account with a persistent Google or Facebook account.

## Database Schema (Prisma)
We employ a robust database design using Prisma that maps cleanly to standard OAuth providers and supports robust user lifecycle states.

```prisma
model User {
  id            String    @id @default(uuid())
  email         String?   @unique
  name          String?
  image         String?
  isAnonymous   Boolean   @default(false)
  deviceId      String?   @unique 
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  accounts      Account[]
}

model Account {
  id                String  @id @default(uuid())
  userId            String
  provider          String  // "google", "facebook"
  providerAccountId String  
  access_token      String?
  refresh_token     String?
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
  @@index([userId])
}
```

## Functional Logic (End-to-End Flow)

1. **Anonymous Auth (`/api/auth/device`)**
   - The client sends a unique, device-generated ID (e.g., from `expo-application` or `react-native-device-info`).
   - The backend hashes the Device ID using SHA-256 (to avoid storing raw PII).
   - If a matching hash is found in the `User` table, it logs the user in.
   - If not found, a new `User` is generated with a `UUIDv4` identifier, `deviceId` set to the hash, and `isAnonymous: true`.

2. **OAuth Registration (`/api/auth/oauth`)**
   - Client sends OAuth tokens and profile info.
   - Backend queries the `Account` table by `provider` and `providerAccountId`. 
   - If exists, user is logged in.
   - If missing, checks for an existing `email` in the `User` table. If none exists, creates a `User` (with `UUIDv4`) and links a new `Account` record.

3. **Account Linking (`/api/auth/link`)**
   - The user decides to "Save Account" by logging in with Google/Facebook.
   - Client sends `anonymousUserId` and new OAuth payload to the backend.
   - Backend verifies the anonymous user exists and is actually anonymous.
   - Backend verifies that the OAuth payload isn't already linked to another user.
   - Backend updates `isAnonymous: false` on the User, patches `email`/`name`/`image` if missing, and creates the `Account` linking record.

## Security Best Practices for Validating Provider Tokens

A critical requirement for ensuring secure OAuth flows—especially on mobile or decoupled clients—is verifying tokens on the backend before creating or authenticating users. **Do not trust client-provided payloads blindly**.

### Google OAuth Token Validation
If the client authenticates using Google, they should send their `idToken` to your backend. The backend must verify it:

```typescript
import { OAuth2Client } from 'google-auth-library';
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function verifyGoogleToken(idToken: string) {
  const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  // Validated! Use payload.sub as providerAccountId, and payload.email
  return payload;
}
```

### Facebook OAuth Token Validation
For Facebook, use the `access_token` provided by the client to query Facebook's Graph API to confirm the user ID.

```typescript
async function verifyFacebookToken(accessToken: string) {
  const res = await fetch(`https://graph.facebook.com/me?fields=id,email,name&access_token=${accessToken}`);
  const data = await res.json();
  if (data.error) throw new Error('Invalid token');
  // Validated! Use data.id as providerAccountId
  return data;
}
```

### Key Considerations:
1. **Never Store Raw Device IDs**: Always run device identifiers through a strong hashing algorithm (like SHA-256).
2. **Prevent Replay Attacks**: Implement nonces with OAuth where supported, and keep OAuth tokens short-lived.
3. **Use HTTPS**: Ensure all API communication occurs over TLS/SSL.
4. **Collision Resistance**: Generate internal user identifiers purely backend-side using universally recognized secure systems like `uuidv4()` or `cuid()`. Never allow the client to specify their desired `userId`.
