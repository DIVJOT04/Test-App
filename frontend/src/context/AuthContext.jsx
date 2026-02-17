import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { authAPI, usersAPI, setTokens, clearTokens, getAccessToken, getRefreshToken } from '../services/api';
import toast from 'react-hot-toast';

// ─── Context ─────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

// ─── Reducer ─────────────────────────────────────────────────────────────────
const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  stats: null,
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_USER':
      return {
        ...state,
        user: action.payload,
        isAuthenticated: !!action.payload,
        isLoading: false,
      };
    case 'SET_STATS':
      return { ...state, stats: action.payload };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    case 'LOGOUT':
      return { ...initialState, isLoading: false };
    default:
      return state;
  }
};

// ─── Provider ────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Initialize auth state from storage
  useEffect(() => {
    const initAuth = async () => {
      const token = getAccessToken();
      if (!token) {
        dispatch({ type: 'SET_LOADING', payload: false });
        return;
      }

      try {
        const response = await usersAPI.getMe();
        const { user, stats } = response.data.data;
        dispatch({ type: 'SET_USER', payload: user });
        dispatch({ type: 'SET_STATS', payload: stats });

        // Cache user in localStorage
        localStorage.setItem('user', JSON.stringify(user));
      } catch (error) {
        // Token invalid - clear everything
        clearTokens();
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    };

    initAuth();
  }, []);

  const register = useCallback(async (formData) => {
    try {
      const response = await authAPI.register(formData);
      const { user, accessToken, refreshToken } = response.data.data;

      setTokens(accessToken, refreshToken);
      localStorage.setItem('user', JSON.stringify(user));
      dispatch({ type: 'SET_USER', payload: user });

      toast.success(`Welcome to TaskFlow, ${user.name.split(' ')[0]}!`);
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed';
      const errors = error.response?.data?.errors;
      return { success: false, message, errors };
    }
  }, []);

  const login = useCallback(async (credentials) => {
    try {
      const response = await authAPI.login(credentials);
      const { user, accessToken, refreshToken } = response.data.data;

      setTokens(accessToken, refreshToken);
      localStorage.setItem('user', JSON.stringify(user));
      dispatch({ type: 'SET_USER', payload: user });

      // Fetch fresh stats
      try {
        const statsRes = await usersAPI.getMe();
        dispatch({ type: 'SET_STATS', payload: statsRes.data.data.stats });
      } catch {}

      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      return { success: false, message };
    }
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      await authAPI.logout(refreshToken);
    } catch {}

    clearTokens();
    dispatch({ type: 'LOGOUT' });
    toast.success('Logged out successfully');
  }, []);

  const updateProfile = useCallback(async (data) => {
    try {
      const response = await usersAPI.updateMe(data);
      const { user } = response.data.data;
      dispatch({ type: 'UPDATE_USER', payload: user });
      localStorage.setItem('user', JSON.stringify(user));
      toast.success('Profile updated!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Update failed';
      return { success: false, message };
    }
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const response = await usersAPI.getMe();
      dispatch({ type: 'SET_STATS', payload: response.data.data.stats });
    } catch {}
  }, []);

  const value = {
    ...state,
    register,
    login,
    logout,
    updateProfile,
    refreshStats,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;
