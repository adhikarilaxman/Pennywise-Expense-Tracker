import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';
import authService from '../services/authService.js';
import { TOKEN_KEY } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    const handleExpired = () => {
      if (active) {
        setUser(null);
        setLoading(false);
      }
    };

    window.addEventListener('auth:expired', handleExpired);

    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
    } else {
      authService.me()
        .then((currentUser) => {
          if (active) setUser(currentUser);
        })
        .catch(() => {
          localStorage.removeItem(TOKEN_KEY);
          if (active) setUser(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
      window.removeEventListener('auth:expired', handleExpired);
    };
  }, []);

  const establishSession = useCallback(({ token, user: authenticatedUser }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const login = useCallback(async (credentials) => {
    const session = await authService.login(credentials);
    return establishSession(session);
  }, [establishSession]);

  const register = useCallback(async (details) => {
    const session = await authService.register(details);
    return establishSession(session);
  }, [establishSession]);

  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout
  }), [user, loading, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
