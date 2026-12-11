import { API_ENDPOINTS } from '../config/api.js';
import { apiRequest } from './apiClient.js';

// Backend contract: auth responses return { session, profile?, message? }.
// Session objects use access_token, optional refresh_token/expires_at, and user.
export const authService = {
  signUp: (account) => apiRequest(API_ENDPOINTS.signUp, { method: 'POST', body: account }),
  signIn: (email, password) => apiRequest(API_ENDPOINTS.signIn, { method: 'POST', body: { email, password } }),
  refresh: (refreshToken) => apiRequest(API_ENDPOINTS.refreshSession, { method: 'POST', body: { refresh_token: refreshToken } }),
  signOut: (token) => apiRequest(API_ENDPOINTS.signOut, { method: 'POST', token }),
  recover: (email, redirectUrl) => apiRequest(API_ENDPOINTS.recoverAccount, { method: 'POST', body: { email, redirect_url: redirectUrl } }),
  resetPassword: (token, password) => apiRequest(API_ENDPOINTS.resetPassword, { method: 'POST', body: { token, password } }),
  getProfile: (token, options = {}) => apiRequest(API_ENDPOINTS.currentUser, { ...options, token }),
  updateProfile: (token, profile) => apiRequest(API_ENDPOINTS.updateCurrentUser, { method: 'PATCH', token, body: profile }),
};

export function persistSession(session, remember) {
  const value = JSON.stringify(session);
  clearSession();
  try { (remember ? localStorage : sessionStorage).setItem('sportify-api-session', value); }
  catch {
    try { sessionStorage.setItem('sportify-api-session', value); }
    catch { throw new Error('This browser is blocking session storage. Enable storage to stay signed in.'); }
  }
}

export function readSession() {
  let stored = null;
  try { stored = localStorage.getItem('sportify-api-session'); } catch { /* Storage may be disabled. */ }
  if (!stored) try { stored = sessionStorage.getItem('sportify-api-session'); } catch { /* Storage may be disabled. */ }
  if (!stored) return null;
  try { return JSON.parse(stored); } catch { return null; }
}

export function isRememberedSession() {
  try { return Boolean(localStorage.getItem('sportify-api-session')); } catch { return false; }
}

export function clearSession() {
  for (const key of ['sportify-api-session', 'sportify-auth-session']) {
    try { localStorage.removeItem(key); } catch { /* Storage may be disabled. */ }
    try { sessionStorage.removeItem(key); } catch { /* Storage may be disabled. */ }
  }
}
