import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { apiFetch } from '../api';

interface AuthContextType {
  isAuthenticated: boolean;
  login: (password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Reads the `exp` claim out of a JWT and returns it as epoch milliseconds, or
 * null if the token is malformed or carries no readable expiry.
 *
 * A JWT is three dot-separated base64url segments; the middle one is the JSON
 * payload, so no library is needed. But base64url swaps two characters for
 * URL-safe ones and drops the padding `atob` expects, and both need undoing.
 *
 * This is a UX check only. It reads the browser's clock and verifies no
 * signature, so it can be wrong in either direction -- the server returning
 * 401 is the real enforcement. The point is to send the owner to the login
 * screen on arrival instead of letting a dead token produce an error page.
 */
function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const { exp } = JSON.parse(atob(padded));

    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

function isTokenUsable(token: string): boolean {
  const expiresAt = getTokenExpiry(token);
  // Unreadable counts as unusable: a token we cannot parse is one the server
  // will not accept either, so send them to login rather than to an error page.
  return expiresAt !== null && expiresAt > Date.now();
}

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (token && isTokenUsable(token)) {
      setIsAuthenticated(true);
    } else if (token) {
      // Expired or unparseable. Drop it here so apiFetch never attaches a dead
      // token to a request, and so ProtectedRoute redirects to /login.
      localStorage.removeItem('token');
    }

    setIsLoading(false);
  }, []);

  const login = async (password: string): Promise<boolean> => {
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (data && data.token) {
        localStorage.setItem('token', data.token);
        setIsAuthenticated(true);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Login failed', error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
