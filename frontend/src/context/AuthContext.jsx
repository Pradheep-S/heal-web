import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { authService } from '../services/authService';
import toast from 'react-hot-toast';

const AuthContext = createContext();

// Auth actions
const AUTH_ACTIONS = {
  LOGIN_START: 'LOGIN_START',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  LOGOUT: 'LOGOUT',
  UPDATE_USER: 'UPDATE_USER',
  SET_LOADING: 'SET_LOADING',
};

// Auth reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.LOGIN_START:
      return {
        ...state,
        loading: true,
        error: null,
      };
    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        loading: false,
        user: action.payload.user,
        token: action.payload.token,
        error: null,
      };
    case AUTH_ACTIONS.LOGIN_FAILURE:
      return {
        ...state,
        loading: false,
        user: null,
        token: null,
        error: action.payload,
      };
    case AUTH_ACTIONS.LOGOUT:
      return {
        ...state,
        loading: false,
        user: null,
        token: null,
        error: null,
      };
    case AUTH_ACTIONS.UPDATE_USER:
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };
    case AUTH_ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: action.payload,
      };
    default:
      return state;
  }
};

// Initial state
const initialState = {
  user: null,
  token: null,
  loading: true,
  error: null,
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Check for existing session on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const token = localStorage.getItem('heal_token');
        const refreshToken = localStorage.getItem('heal_refresh_token');
        
        if (token && refreshToken) {
          // Verify token with backend
          const response = await authService.verifyToken();
          if (response.success) {
            dispatch({
              type: AUTH_ACTIONS.LOGIN_SUCCESS,
              payload: {
                user: response.data.user,
                token: token,
              },
            });
          } else {
            // Token invalid, try to refresh
            const refreshSuccessful = await refreshTokens();
            if (!refreshSuccessful) {
              // Only clear auth if refresh explicitly fails
              // Don't logout on network errors or 500 server errors
              console.warn('Failed to refresh token, user will need to login again');
            }
          }
        } else {
          dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        // More resilient error handling - only logout on auth-specific errors
        if (error?.response?.status === 401 || error?.response?.status === 403) {
          logout();
        } else {
          // For server errors (500) or network issues, keep user logged in locally
          // They can still use the app and auth will retry on next request
          dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        }
      }
    };

    initializeAuth();
  }, []);

  // Login function
  const login = async (credentials) => {
    dispatch({ type: AUTH_ACTIONS.LOGIN_START });
    
    try {
      const response = await authService.login(credentials);
      
      if (response.success) {
        // Store tokens
        localStorage.setItem('heal_token', response.data.accessToken);
        localStorage.setItem('heal_refresh_token', response.data.refreshToken);
        
        dispatch({
          type: AUTH_ACTIONS.LOGIN_SUCCESS,
          payload: {
            user: response.data.user,
            token: response.data.accessToken,
          },
        });
        
        toast.success(`Welcome back, ${response.data.user.name}!`);
        return { success: true };
      } else {
        dispatch({
          type: AUTH_ACTIONS.LOGIN_FAILURE,
          payload: response.error,
        });
        toast.error(response.error);
        return { success: false, error: response.error };
      }
    } catch (error) {
      const errorMessage = error.message || 'Login failed. Please try again.';
      dispatch({
        type: AUTH_ACTIONS.LOGIN_FAILURE,
        payload: errorMessage,
      });
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Logout function
  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local storage
      localStorage.removeItem('heal_token');
      localStorage.removeItem('heal_refresh_token');
      
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
      toast.success('Logged out successfully');
    }
  };

  // Refresh tokens
  const refreshTokens = async () => {
    try {
      const refreshToken = localStorage.getItem('heal_refresh_token');
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await authService.refreshToken(refreshToken);
      
      if (response.success) {
        localStorage.setItem('heal_token', response.data.accessToken);
        localStorage.setItem('heal_refresh_token', response.data.refreshToken);
        
        dispatch({
          type: AUTH_ACTIONS.LOGIN_SUCCESS,
          payload: {
            user: response.data.user,
            token: response.data.accessToken,
          },
        });
        
        return true;
      } else {
        // Only logout on explicit auth failures, not server errors
        if (response.error && (response.error.includes('401') || response.error.includes('403') || response.error.includes('invalid') || response.error.includes('expired'))) {
          logout();
        }
        return false;
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      // Only logout on explicit auth failures (401, 403), not on server errors (500) or network issues
      if (error?.response?.status === 401 || error?.response?.status === 403) {
        logout();
      }
      return false;
    }
  };

  // Update user profile
  const updateUser = (userData) => {
    dispatch({
      type: AUTH_ACTIONS.UPDATE_USER,
      payload: userData,
    });
  };

  // Get user permissions
  const hasPermission = (permission) => {
    if (!state.user) return false;
    
    const rolePermissions = {
      faculty: ['read_own_data', 'create_performance_entry'],
      sub_district: ['read_sub_district_data', 'manage_facilities'],
      district: ['read_district_data', 'manage_users', 'generate_reports'],
      state: ['read_state_data', 'manage_districts', 'advanced_analytics'],
      admin: ['read_all_data', 'manage_system', 'user_management'],
      superadmin: ['full_access']
    };
    
    const userPermissions = rolePermissions[state.user.role] || [];
    return userPermissions.includes(permission) || userPermissions.includes('full_access');
  };

  // Check if user can access location
  const canAccessLocation = (district, state) => {
    if (!state.user) return false;
    
    const user = state.user;
    const userRole = user.role;
    
    // Superadmin and admin can access all locations
    if (['superadmin', 'admin'].includes(userRole)) {
      return true;
    }
    
    // State role can access their state
    if (userRole === 'state') {
      return user.state === state;
    }
    
    // District role can access their district
    if (userRole === 'district') {
      return user.district === district && user.state === state;
    }
    
    // Sub-district and faculty roles have more specific access
    if (['sub_district', 'faculty'].includes(userRole)) {
      return user.district === district && user.state === state;
    }
    
    return false;
  };

  const value = {
    ...state,
    login,
    logout,
    updateUser,
    refreshTokens,
    hasPermission,
    canAccessLocation,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;