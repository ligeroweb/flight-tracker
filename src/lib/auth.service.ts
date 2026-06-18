import { User } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      'JWT_SECRET environment variable is not set. ' +
      'Refusing to start with an insecure default.'
    );
  }
  return secret;
}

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
   * Generates a JWT for a given user ID.
   */
  static generateAuthToken(userId: string): string {
    return jwt.sign({ userId }, getJwtSecret(), { expiresIn: '7d' });
  }

  /**
   * Verifies a JWT and returns the decoded payload.
   */
  static verifyAuthToken(token: string): { userId: string } | null {
    try {
      return jwt.verify(token, getJwtSecret()) as { userId: string };
    } catch (error) {
      console.error('Invalid auth token:', error);
      return null;
    }
  }

  /**
   * Retrieves a user from the database based on a JWT.
   */
  static async getViewer(token: string): Promise<User | null> {
    const decoded = this.verifyAuthToken(token);
    if (!decoded) {
      return null;
    }
    return prisma.user.findUnique({ where: { id: decoded.userId } });
  }

  /**
   * 1. Automatic Anonymous User Creation
   * Creates or retrieves a user tied to a specific physical device identifier.
   */
  static async authenticateDevice(deviceId: string): Promise<{ user: User; token: string }> {
    try {
      const hashedDeviceId = this.hashDeviceId(deviceId);

      let user = await prisma.user.findUnique({
        where: { deviceId: hashedDeviceId },
      });

      if (!user) {
        user = await prisma.user.create({
          data: {
            id: this.generateUserId(),
            deviceId: hashedDeviceId,
            isAnonymous: true,
          },
        });
      }

      const token = this.generateAuthToken(user.id);
      return { user, token };
    } catch (error) {
      console.error('Error in authenticateDevice:', error);
      throw new Error('Could not authenticate device.');
    }
  }

  /**
   * 2. OAuth-based Registration/Login
   * Automatically creates or retrieves a user based on OAuth authentication payloads.
   */
  static async authenticateOAuth(payload: OAuthPayload): Promise<{ user: User; token: string }> {
    try {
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
        await prisma.account.update({
          where: { id: existingAccount.id },
          data: {
            access_token: payload.accessToken,
            refresh_token: payload.refreshToken,
          },
        });
        const token = this.generateAuthToken(existingAccount.user.id);
        return { user: existingAccount.user, token };
      }

      let user;
      if (payload.email) {
        user = await prisma.user.findUnique({
          where: { email: payload.email },
        });
      }

      if (!user) {
        try {
          user = await prisma.user.create({
            data: {
              id: this.generateUserId(),
              email: payload.email,
              name: payload.name,
              image: payload.image,
              isAnonymous: false,
            },
          });
        } catch (error) {
          // Handle potential race condition where user is created between find and create
          if (payload.email) {
            user = await prisma.user.findUnique({
              where: { email: payload.email },
            });
            if (!user) throw error; // Rethrow if user still not found
          } else {
            throw error;
          }
        }
      }

      await prisma.account.create({
        data: {
          userId: user.id,
          provider: payload.provider,
          providerAccountId: payload.providerAccountId,
          access_token: payload.accessToken,
          refresh_token: payload.refreshToken,
        },
      });

      const token = this.generateAuthToken(user.id);
      return { user, token };
    } catch (error) {
      console.error('Error in authenticateOAuth:', error);
      throw new Error('Could not authenticate with OAuth.');
    }
  }

  /**
   * 3. Account Linking
   * Seamlessly merges an anonymous device-based account with a persistent Google/Facebook account.
   */
  static async linkAnonymousAccountToOAuth(
    anonymousUserId: string,
    payload: OAuthPayload
  ): Promise<{ user: User; token: string }> {
    try {
      const anonymousUser = await prisma.user.findUnique({
        where: { id: anonymousUserId },
      });

      if (!anonymousUser || !anonymousUser.isAnonymous) {
        throw new Error('User is not an anonymous user or does not exist.');
      }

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

      const updatedUser = await prisma.user.update({
        where: { id: anonymousUserId },
        data: {
          isAnonymous: false,
          email: payload.email,
          name: payload.name,
          image: payload.image,
        },
      });

      await prisma.account.create({
        data: {
          userId: updatedUser.id,
          provider: payload.provider,
          providerAccountId: payload.providerAccountId,
          access_token: payload.accessToken,
          refresh_token: payload.refreshToken,
        },
      });

      const token = this.generateAuthToken(updatedUser.id);
      return { user: updatedUser, token };
    } catch (error) {
      console.error('Error in linkAnonymousAccountToOAuth:', error);
      throw new Error('Could not link anonymous account.');
    }
  }
}
