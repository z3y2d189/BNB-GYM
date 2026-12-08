import { apiRequest } from './api.js';

export const getStoreProducts = () => apiRequest('/store/products');

export const getStoreCategories = () => apiRequest('/store/categories');

export const createStoreOrder = (order) => apiRequest('/store/orders', {
  method: 'POST',
  body: order,
});

export const getCurrentUser = (token) => apiRequest('/auth/me', { token });

export const updateProfile = (token, profile) => apiRequest('/auth/profile', {
  method: 'PATCH',
  token,
  body: profile,
});

export const deleteAccount = (token) => apiRequest('/auth/account', {
  method: 'DELETE',
  token,
});

export const getTrainerMembers = (token) => apiRequest('/trainer/members', { token });

export const getTrainerMember = (token, memberId) => apiRequest(
  `/trainer/members/${encodeURIComponent(memberId)}`,
  { token },
);

export const getNutritionProfile = (token) => apiRequest('/nutrition-profile', { token });

export const updateNutritionProfile = (token, profile) => apiRequest('/nutrition-profile', {
  method: 'PATCH',
  token,
  body: profile,
});

export const getTrainerMemberNutritionProfile = (token, memberId) => apiRequest(
  `/trainer/members/${encodeURIComponent(memberId)}/nutrition-profile`,
  { token },
);

export const getAdminUsers = (token, filters = {}) => {
  const query = new URLSearchParams(filters).toString();
  return apiRequest(`/admin/users${query ? `?${query}` : ''}`, { token });
};

export const changeAdminUserRole = (token, userId, role) => apiRequest(
  `/admin/users/${encodeURIComponent(userId)}/role`,
  { method: 'PATCH', token, body: { role } },
);

export const deleteAdminUser = (token, userId) => apiRequest(
  `/admin/users/${encodeURIComponent(userId)}`,
  { method: 'DELETE', token },
);

export const getAdminStoreOrders = (token, page = 1) => apiRequest(
  `/admin/store/orders?page=${encodeURIComponent(page)}`,
  { token },
);

export const updateAdminStoreOrderStatus = (token, orderId, status) => apiRequest(
  `/admin/store/orders/${encodeURIComponent(orderId)}/status`,
  { method: 'PATCH', token, body: { status } },
);
