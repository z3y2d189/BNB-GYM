import { apiFetch } from '../api/client';

export const getNutritionProfile = () => apiFetch('/nutrition-profile');

export const updateNutritionProfile = (profile) => apiFetch('/nutrition-profile', {
  method: 'PATCH',
  body: profile,
});

export const getTrainerMemberNutritionProfile = (memberId) => apiFetch(
  `/trainer/members/${encodeURIComponent(memberId)}/nutrition-profile`,
);

export const getMemberTrainingRequests = () => apiFetch('/training-requests');

export const getTrainerTrainingMembers = () => apiFetch('/trainer/members');

export const getTrainingMessages = (participantId, afterId) => {
  const query = afterId !== undefined && afterId !== null
    ? `?after_id=${encodeURIComponent(afterId)}`
    : '';
  return apiFetch(`/conversations/${encodeURIComponent(participantId)}/messages${query}`);
};

export const sendTrainingMessage = (participantId, body) => apiFetch(
  `/conversations/${encodeURIComponent(participantId)}/messages`,
  { method: 'POST', body: { body } },
);

export const getAnnouncements = (afterId) => {
  const query = afterId !== undefined && afterId !== null
    ? `?after_id=${encodeURIComponent(afterId)}`
    : '';
  return apiFetch(`/announcements${query}`);
};

export const getAdminAnnouncements = () => apiFetch('/admin/announcements');

export const publishAnnouncement = (title, body) => apiFetch('/admin/announcements', {
  method: 'POST',
  body: { title, body },
});

export const getTrainerAvailability = () => apiFetch('/trainer/availability');

export const updateTrainerAvailability = (slots) => apiFetch('/trainer/availability', {
  method: 'PUT',
  body: { slots },
});

export const getTrainerMemberNotes = (memberId) => apiFetch(
  `/trainer/members/${encodeURIComponent(memberId)}/notes`,
);

export const addTrainerMemberNote = (memberId, body) => apiFetch(
  `/trainer/members/${encodeURIComponent(memberId)}/notes`,
  { method: 'POST', body: { body } },
);

export const getMemberTrainingNotes = () => apiFetch('/training-notes');
