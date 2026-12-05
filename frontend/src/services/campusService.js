import api from './api';

export const authService = {
  login: async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    return res.data;
  },
  register: async (userData) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // ignore
    }
    localStorage.removeItem('campuspilot_token');
    localStorage.removeItem('campuspilot_user');
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  getDepartments: async () => {
    const res = await api.get('/users/departments');
    return res.data;
  },
  getSkills: async () => {
    const res = await api.get('/users/skills');
    return res.data;
  },
  updateProfile: async (data) => {
    const res = await api.put('/users/profile', data);
    return res.data;
  }
};

export const lostFoundService = {
  getLostItems: async (params) => {
    const res = await api.get('/lost-found/lost', { params });
    return res.data;
  },
  reportLostItem: async (data) => {
    const res = await api.post('/lost-found/lost', data);
    return res.data;
  },
  getFoundItems: async (params) => {
    const res = await api.get('/lost-found/found', { params });
    return res.data;
  },
  reportFoundItem: async (data) => {
    const res = await api.post('/lost-found/found', data);
    return res.data;
  },
  getMatches: async () => {
    const res = await api.get('/lost-found/matches');
    return res.data;
  },
  resolveMatch: async (matchId) => {
    const res = await api.put(`/lost-found/matches/${matchId}/resolve`);
    return res.data;
  }
};

export const noticeService = {
  getNotices: async (params) => {
    const res = await api.get('/notices', { params });
    return res.data;
  },
  getNoticeById: async (id) => {
    const res = await api.get(`/notices/${id}`);
    return res.data;
  },
  createNotice: async (data) => {
    const res = await api.post('/notices', data);
    return res.data;
  },
  updateNotice: async (id, data) => {
    const res = await api.put(`/notices/${id}`, data);
    return res.data;
  },
  deleteNotice: async (id) => {
    const res = await api.delete(`/notices/${id}`);
    return res.data;
  },
  markRead: async (id, isRead) => {
    const res = await api.post(`/notices/${id}/read`, { is_read: isRead });
    return res.data;
  },
  toggleBookmark: async (id, isBookmarked = null) => {
    const res = await api.post(`/notices/${id}/bookmark`, isBookmarked === null ? {} : { is_bookmarked: isBookmarked });
    return res.data;
  },
  uploadAttachment: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/notices/upload-attachment', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data;
  },
  summarizeText: async (data) => {
    const res = await api.post('/notices/summarize-text', data);
    return res.data;
  }
};

export const roomService = {
  getRooms: async (params) => {
    const res = await api.get('/rooms', { params });
    return res.data;
  },
  getBuildings: async () => {
    const res = await api.get('/rooms/buildings');
    return res.data;
  },
  reserveRoom: async (data) => {
    const res = await api.post('/rooms/reserve', data);
    return res.data;
  }
};

export const navigationService = {
  getLocations: async () => {
    const res = await api.get('/navigation/locations');
    return res.data;
  },
  getNodes: async () => {
    const res = await api.get('/navigation/nodes');
    return res.data;
  },
  calculatePath: async (data) => {
    const res = await api.post('/navigation/path', data);
    return res.data;
  }
};

export const teamService = {
  getTeams: async (params) => {
    const res = await api.get('/teams', { params });
    return res.data;
  },
  createTeam: async (data) => {
    const res = await api.post('/teams', data);
    return res.data;
  },
  updateTeam: async (teamId, data) => {
    const res = await api.put(`/teams/${teamId}`, data);
    return res.data;
  },
  getRecommendations: async (teamId) => {
    const res = await api.get(`/teams/${teamId}/recommendations`);
    return res.data;
  },
  joinTeam: async (teamId, role = 'Project Contributor', message = '') => {
    const res = await api.post(`/teams/${teamId}/join`, { role, message });
    return res.data;
  },
  decideJoinRequest: async (teamId, memberId, action) => {
    const res = await api.put(`/teams/${teamId}/requests/${memberId}`, { action });
    return res.data;
  }
};

export const busService = {
  getBusRoutes: async () => {
    const res = await api.get('/buses');
    return res.data;
  },
  getVehicles: async () => {
    const res = await api.get('/buses/vehicles');
    return res.data;
  }
};

export const studySpotService = {
  getStudySpots: async (params) => {
    const res = await api.get('/study-spots', { params });
    return res.data;
  }
};

export const eventService = {
  getEvents: async (params) => {
    const res = await api.get('/events', { params });
    return res.data;
  },
  getEventById: async (id) => {
    const res = await api.get(`/events/${id}`);
    return res.data;
  },
  createEvent: async (data) => {
    const res = await api.post('/events', data);
    return res.data;
  },
  updateEvent: async (id, data) => {
    const res = await api.put(`/events/${id}`, data);
    return res.data;
  },
  cancelEvent: async (id) => {
    const res = await api.put(`/events/${id}/cancel`);
    return res.data;
  },
  registerForEvent: async (id) => {
    const res = await api.post(`/events/${id}/register`);
    return res.data;
  },
  cancelRegistration: async (id) => {
    const res = await api.delete(`/events/${id}/register`);
    return res.data;
  },
  toggleReminder: async (id) => {
    const res = await api.post(`/events/${id}/reminder`);
    return res.data;
  },
  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/events/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data;
  }
};

export const emergencyService = {
  getContacts: async () => {
    const res = await api.get('/emergency/contacts');
    return res.data;
  },
  triggerSOS: async (data) => {
    const res = await api.post('/emergency/sos', data);
    return res.data;
  }
};

export const notificationService = {
  getNotifications: async () => {
    const res = await api.get('/notifications');
    return res.data;
  },
  markAsRead: async (id) => {
    const res = await api.put(`/notifications/${id}/read`);
    return res.data;
  },
  markAllAsRead: async () => {
    const res = await api.put('/notifications/read-all');
    return res.data;
  }
};

export const searchService = {
  searchCampus: async (query) => {
    const res = await api.get('/search', { params: { q: query } });
    return res.data;
  }
};

export const assistantService = {
  getConversations: async () => {
    const res = await api.get('/assistant/conversations');
    return res.data;
  },
  createConversation: async (title = 'New Campus Conversation') => {
    const res = await api.post('/assistant/conversations', { title });
    return res.data;
  },
  getConversation: async (conversationId) => {
    const res = await api.get(`/assistant/conversations/${conversationId}`);
    return res.data;
  },
  deleteConversation: async (conversationId) => {
    const res = await api.delete(`/assistant/conversations/${conversationId}`);
    return res.data;
  },
  sendMessage: async (message, conversationId = null) => {
    const res = await api.post('/assistant/chat', {
      message,
      conversation_id: conversationId
    });
    return res.data;
  }
};

export const summaryService = {
  getHistory: async () => {
    const res = await api.get('/summaries');
    return res.data;
  },
  getSummary: async (summaryId) => {
    const res = await api.get(`/summaries/${summaryId}`);
    return res.data;
  },
  summarizeNotice: async (noticeId, length = 'medium') => {
    const res = await api.post(`/summaries/notice/${noticeId}`, { length });
    return res.data;
  },
  summarizeText: async (data) => {
    const res = await api.post('/summaries/text', data);
    return res.data;
  },
  uploadAndSummarize: async (file, length = 'medium', title = '') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('length', length);
    if (title) formData.append('title', title);
    const res = await api.post('/summaries/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data;
  },
  regenerateSummary: async (summaryId, length = 'medium') => {
    const res = await api.post(`/summaries/${summaryId}/regenerate`, { length });
    return res.data;
  },
  deleteSummary: async (summaryId) => {
    const res = await api.delete(`/summaries/${summaryId}`);
    return res.data;
  }
};

export const adminService = {
  getStats: async () => {
    const res = await api.get('/admin/stats');
    return res.data;
  },
  getUsers: async () => {
    const res = await api.get('/admin/users');
    return res.data;
  },
  toggleUserStatus: async (userId) => {
    const res = await api.put(`/admin/users/${userId}/toggle-status`);
    return res.data;
  },
  deleteUser: async (userId) => {
    const res = await api.delete(`/admin/users/${userId}`);
    return res.data;
  }
};

export const maintenanceService = {
  getDashboard: async () => {
    const res = await api.get('/maintenance/dashboard');
    return res.data;
  },
  getAnalytics: async () => {
    const res = await api.get('/maintenance/analytics');
    return res.data;
  },
  getTechnicians: async () => {
    const res = await api.get('/maintenance/technicians');
    return res.data;
  },
  getAssets: async (params) => {
    const res = await api.get('/maintenance/assets', { params });
    return res.data;
  },
  getAssetDetail: async (assetId) => {
    const res = await api.get(`/maintenance/assets/${assetId}`);
    return res.data;
  },
  lookupAsset: async (code) => {
    const res = await api.get('/maintenance/assets/lookup', { params: { code } });
    return res.data;
  },
  createAsset: async (data) => {
    const res = await api.post('/maintenance/assets', data);
    return res.data;
  },
  updateAsset: async (assetId, data) => {
    const res = await api.put(`/maintenance/assets/${assetId}`, data);
    return res.data;
  },
  schedulePreventive: async (assetId, data) => {
    const res = await api.post(`/maintenance/assets/${assetId}/preventive`, data);
    return res.data;
  },
  completePreventive: async (scheduleId) => {
    const res = await api.put(`/maintenance/preventive/${scheduleId}/complete`);
    return res.data;
  },
  uploadComplaintImage: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/maintenance/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data;
  },
  analyzeComplaintAI: async (data) => {
    const res = await api.post('/maintenance/ai/analyze', data);
    return res.data;
  },
  getComplaints: async (params) => {
    const res = await api.get('/maintenance/complaints', { params });
    return res.data;
  },
  getComplaintDetail: async (complaintId) => {
    const res = await api.get(`/maintenance/complaints/${complaintId}`);
    return res.data;
  },
  submitComplaint: async (data) => {
    const res = await api.post('/maintenance/complaints', data);
    return res.data;
  },
  assignComplaint: async (complaintId, data) => {
    const res = await api.put(`/maintenance/complaints/${complaintId}/assign`, data);
    return res.data;
  },
  updateComplaintStatus: async (complaintId, data) => {
    const res = await api.put(`/maintenance/complaints/${complaintId}/status`, data);
    return res.data;
  }
};
