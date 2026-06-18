import crypto from 'crypto';
import jwt from 'jsonwebtoken';

// Mock PrismaClient before importing the module under test
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    account: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  })),
}));

import { AuthService } from '@/lib/auth.service';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key';

describe('AuthService', () => {
  describe('generateUserId', () => {
    it('returns a valid UUID v4 string', () => {
      const id = AuthService.generateUserId();
      expect(id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });

    it('returns unique values on successive calls', () => {
      const ids = new Set(Array.from({ length: 50 }, () => AuthService.generateUserId()));
      expect(ids.size).toBe(50);
    });
  });

  describe('hashDeviceId', () => {
    it('returns a 64-char hex SHA-256 hash', () => {
      const hash = AuthService.hashDeviceId('test-device');
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('produces the same hash for the same input', () => {
      const a = AuthService.hashDeviceId('device-abc');
      const b = AuthService.hashDeviceId('device-abc');
      expect(a).toBe(b);
    });

    it('produces different hashes for different inputs', () => {
      const a = AuthService.hashDeviceId('device-1');
      const b = AuthService.hashDeviceId('device-2');
      expect(a).not.toBe(b);
    });

    it('matches the expected SHA-256 output', () => {
      const input = 'my-device-id';
      const expected = crypto.createHash('sha256').update(input).digest('hex');
      expect(AuthService.hashDeviceId(input)).toBe(expected);
    });
  });

  describe('generateAuthToken', () => {
    it('returns a valid JWT string', () => {
      const token = AuthService.generateAuthToken('user-123');
      expect(typeof token).toBe('string');
      const parts = token.split('.');
      expect(parts).toHaveLength(3);
    });

    it('encodes the userId in the payload', () => {
      const token = AuthService.generateAuthToken('user-xyz');
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      expect(decoded.userId).toBe('user-xyz');
    });

    it('sets a 7-day expiration', () => {
      const token = AuthService.generateAuthToken('user-1');
      const decoded = jwt.decode(token) as { exp: number; iat: number };
      const diff = decoded.exp - decoded.iat;
      expect(diff).toBe(7 * 24 * 60 * 60);
    });
  });

  describe('verifyAuthToken', () => {
    it('returns decoded payload for a valid token', () => {
      const token = AuthService.generateAuthToken('user-abc');
      const result = AuthService.verifyAuthToken(token);
      expect(result).not.toBeNull();
      expect(result!.userId).toBe('user-abc');
    });

    it('returns null for an invalid token', () => {
      const result = AuthService.verifyAuthToken('invalid.token.string');
      expect(result).toBeNull();
    });

    it('returns null for an expired token', () => {
      const token = jwt.sign({ userId: 'old' }, JWT_SECRET, { expiresIn: '-1s' });
      const result = AuthService.verifyAuthToken(token);
      expect(result).toBeNull();
    });

    it('returns null for a token signed with a different secret', () => {
      const token = jwt.sign({ userId: 'spoofed' }, 'wrong-secret', { expiresIn: '7d' });
      const result = AuthService.verifyAuthToken(token);
      expect(result).toBeNull();
    });
  });
});
