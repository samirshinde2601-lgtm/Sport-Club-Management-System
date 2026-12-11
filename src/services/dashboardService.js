import { API_ENDPOINTS, ENABLE_SEED_DATA } from '../config/api.js';
import { seedDashboardOverview } from '../data/seedData.js';
import { apiRequest } from './apiClient.js';

export async function getDashboardOverview({ signal } = {}) {
  // This path is only enabled explicitly for a labeled design preview.
  if (ENABLE_SEED_DATA) return seedDashboardOverview;
  return apiRequest(API_ENDPOINTS.dashboardOverview, { signal });
}
