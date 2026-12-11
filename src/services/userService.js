import { API_ENDPOINTS } from '../config/api.js';
import { apiRequest } from './apiClient.js';

export function getCurrentUser(token, options = {}) {
  return apiRequest(API_ENDPOINTS.currentUser, { ...options, token });
}

export function updateCurrentUser(token, profile, options = {}) {
  return apiRequest(API_ENDPOINTS.updateCurrentUser, { ...options, method: 'PATCH', body: profile, token });
}
