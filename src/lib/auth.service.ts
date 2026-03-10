import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

const prisma = new PrismaClient();

export interface OAuthPayload {
  provider: 'google' | 'facebook';
  providerAccountId: string;
  email?: string;
  name?: string;
  image?: string;
  accessToken?: string;
  refreshToken?: string;
}

export class AuthService {
  /**
   * Generates a collision-resistant unique User ID based on UUIDv4.
   * UUIDv4 guarantees low collision probability across distributed systems.
   */
  static generateUserId(): string {
    return uuidv4();
  }

  /**
   * Hashes a device ID to prevent storing raw device identifiers (like IMEI/MAC).
   */
  static hashDeviceId(deviceId: string): string {
    return crypto.createHash('sha256').update(deviceId).digest('hex');
  }

  /**
   * 1. Automatic Anonymous User Creation
   * Creates or retrieves a user tied to a specific physical device identifier.
   */
  static async authenticateDevice(deviceId: string) {
    const hashedDeviceId = this.hashDeviceId(deviceId);

    // Check if the anonymous device already exists
    let user = await prisma.user.findUnique({
      where: { deviceId: hashedDeviceId },
    });

    if (!user) {
      // Automatically create a new user for this device
      user = await prisma.user.create({
        data: {
          id: this.generateUserId(),
          deviceId: hashedDeviceId,
          isAnonymous: true,
        },
      });
    }

    return user;
  }

  /**
   * 2. OAuth-based Registration/Login
   * Automatically creates or retrieves a user based on OAuth authentication payloads.
   */
  static async authenticateOAuth(payload: OAuthPayload) {
    // 1. Check if the OAuth account is already linked to a user
    const existingAccount = await prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: payload.provider,
          providerAccountId: payload.providerAccountId,
        },
      },
      include: { user: true },
    });

    if (existingAccount) {
      // Update tokens if provided
      await prisma.account.update({
        where: { id: existingAccount.id },
        data: {
          access_token: payload.accessToken,
          refresh_token: payload.refreshToken,
        },
      });
      return existingAccount.user;
    }

    // 2. Check if a user with the same email exists
    let user;
    if (payload.email) {
      user = await prisma.user.findUnique({
        where: { email: payload.email },
      });
    }

    if (!user) {
      // 3. Create a new user if none exists
      user = await prisma.user.create({
        data: {
          id: this.generateUserId(),
          email: payload.email,
          name: payload.name,
          image: payload.image,
          isAnonymous: false,
        },
      });
    }

    // 4. Link the new account to the user
    await prisma.account.create({
      data: {
        userId: user.id,
        provider: payload.provider,
        providerAccountId: payload.providerAccountId,
        access_token: payload.accessToken,
        refresh_token: payload.refreshToken,
      },
    });

    return user;
  }

  /**
   * 3. Account Linking
   * Seamlessly merges an anonymous device-based account with a persistent Google/Facebook account.
   */
  static async linkAnonymousAccountToOAuth(
    anonymousUserId: string,
    payload: OAuthPayload
  ) {
    // 1. Verify the anonymous user exists
    const anonymousUser = await prisma.user.findUnique({
      where: { id: anonymousUserId },
    });

    if (!anonymousUser || !anonymousUser.isAnonymous) {
      throw new Error('User is not an anonymous user or does not exist.');
    }

    // 2. Check if the OAuth account already exists for someone else
    const existingAccount = await prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: payload.provider,
          providerAccountId: payload.providerAccountId,
        },
      },
    });

    if (existingAccount) {
      throw new Error('This OAuth account is already linked to another user.');
    }

    // 3. Update the anonymous user to a persistent user
    const updatedUser = await prisma.user.update({
      where: { id: anonymousUserId },
      data: {
        isAnonymous: false,
        email: payload.email || anonymousUser.email,
        name: payload.name || anonymousUser.name,
        image: payload.image || anonymousUser.image,
      },
    });

    // 4. Create the OAuth account link
    await prisma.account.create({
      data: {
        userId: updatedUser.id,
        provider: payload.provider,
        providerAccountId: payload.providerAccountId,
        access_token: payload.accessToken,
        refresh_token: payload.refreshToken,
      },
    });

    return updatedUser;
  }
}
