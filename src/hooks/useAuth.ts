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
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      return data.user;
    }
  } catch (error) {
    console.error('Failed to fetch user', error);
  }
  return null;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const deviceId = getDeviceId();

    const authenticate = async () => {
      let currentUser = await fetchMe();

      if (!currentUser) {
        try {
          const res = await fetch('/api/auth/device', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deviceId }),
          });
          if (res.ok) {
            const data = await res.json();
            currentUser = data.user;
          }
        } catch (error) {
          console.error('Device authentication failed', error);
        }
      }
      
      setUser(currentUser);
      setLoading(false);
    };

    authenticate();
  }, []);

  const login = useCallback(async (provider: 'google' | 'facebook', data: any) => {
    const res = await fetch('/api/auth/oauth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, provider }),
    });

    if (res.ok) {
      const { user: loggedInUser } = await res.json();
      setUser(loggedInUser);
    } else {
      console.error('OAuth login failed');
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (error) {
      console.error('Logout failed', error);
    }
  }, []);

  return { user, loading, login, logout };
}
