import { useState, useEffect, useCallback } from 'react';
import { authService, User } from './authService';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

interface UseAuthReturn extends AuthState {
  login: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  // Initialize and listen to auth state changes
  useEffect(() => {
    const unsubscribe = authService.subscribe((user) => {
      setAuthState(prev => ({
        ...prev,
        user,
        loading: false,
        error: null,
      }));
    });

    // Check initial auth state
    const checkInitialAuth = async () => {
      const user = authService.getCurrentUser();
      setAuthState(prev => ({
        ...prev,
        user,
        loading: false,
      }));
    };
    checkInitialAuth();

    return () => unsubscribe();
  }, []);

  const login = useCallback(async (user: User) => {
    setAuthState(prev => ({ ...prev, loading: true, error: null }));
    try {
      // The user is already set by the auth service
      // Just wait for the state to update
    } catch (error) {
      setAuthState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error al iniciar sesión',
        loading: false,
      }));
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthState(prev => ({ ...prev, loading: true, error: null }));
    try {
      await authService.signOut();
    } catch (error) {
      setAuthState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error al cerrar sesión',
        loading: false,
      }));
    }
  }, []);

  const checkAuth = useCallback(async () => {
    setAuthState(prev => ({ ...prev, loading: true }));
    try {
      const user = authService.getCurrentUser();
      setAuthState(prev => ({
        ...prev,
        user,
        loading: false,
      }));
    } catch (error) {
      setAuthState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error al verificar autenticación',
        loading: false,
      }));
    }
  }, []);

  return {
    ...authState,
    login,
    logout,
    checkAuth,
  };
}

export { User } from './authService';
