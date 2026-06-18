import { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { User } from '@prisma/client';

const getDeviceId = () => {
  let deviceId = localStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = uuidv4();
    localStorage.setItem('deviceId', deviceId);
  }
  return deviceId;
};

async function fetchMe(): Promise<User | null> {
  const res = await fetch('/api/auth/me');
  if (!res.ok) {
    throw new Error(`Failed to fetch user: ${res.status}`);
  }
  const data = await res.json();
  return data.user;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const deviceId = getDeviceId();

    const authenticate = async () => {
      try {
        const currentUser = await fetchMe();
        if (currentUser) {
          setUser(currentUser);
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Failed to fetch current user:', err);
      }

      try {
        const res = await fetch('/api/auth/device', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId }),
        });
        if (!res.ok) {
          throw new Error(`Device authentication failed: ${res.status}`);
        }
        const data = await res.json();
        setUser(data.user);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Authentication failed';
        console.error('Device authentication failed:', err);
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    authenticate();
  }, []);

  const login = useCallback(async (provider: 'google' | 'facebook', data: Record<string, unknown>) => {
    setError(null);
    try {
      const res = await fetch('/api/auth/oauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, provider }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `OAuth login failed: ${res.status}`);
      }

      const { user: loggedInUser } = await res.json();
      setUser(loggedInUser);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      console.error('OAuth login failed:', err);
      setError(message);
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) {
        throw new Error(`Logout failed: ${res.status}`);
      }
      setUser(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Logout failed';
      console.error('Logout failed:', err);
      setError(message);
      throw err;
    }
  }, []);

  return { user, loading, error, login, logout };
}
