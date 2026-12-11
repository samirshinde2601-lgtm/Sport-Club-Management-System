const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (configuredBaseUrl || '').replace(/\/$/, '');
export const API_TIMEOUT_MS = Math.max(1000, Number(import.meta.env.VITE_API_TIMEOUT_MS) || 10000);
export const ENABLE_SEED_DATA = (import.meta.env.VITE_ENABLE_SEED_DATA ?? 'true').trim().toLowerCase() === 'true';

export const API_ENDPOINTS = Object.freeze({
  dashboardOverview: '/dashboard/overview',
  signUp: '/auth/signup',
  signIn: '/auth/login',
  refreshSession: '/auth/refresh',
  signOut: '/auth/logout',
  recoverAccount: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',
  currentUser: '/users/me',
  updateCurrentUser: '/users/me',
  memberships: '/memberships',
});
