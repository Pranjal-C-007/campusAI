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
  getTeams: async () => {
    const res = await api.get('/teams');
    return res.data;
  },
  createTeam: async (data) => {
    const res = await api.post('/teams', data);
    return res.data;
  },
  getRecommendations: async (teamId) => {
    const res = await api.get(`/teams/${teamId}/recommendations`);
    return res.data;
  },
  joinTeam: async (teamId, role) => {
    const res = await api.post(`/teams/${teamId}/join`, null, { params: { role } });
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
  getNotifications: async (params) => {
    const res = await api.get('/notifications', { params });
    return res.data;
  },
  getUnreadCount: async () => {
    const res = await api.get('/notifications/unread-count');
    return res.data;
  },
  getTargets: async () => {
    const res = await api.get('/notifications/targets');
    return res.data;
  },
  createNotification: async (data) => {
    const res = await api.post('/notifications', data);
    return res.data;
  },
  markAsRead: async (id) => {
    const res = await api.put(`/notifications/${id}/read`);
    return res.data;
  },
  markAllAsRead: async () => {
    const res = await api.put('/notifications/read-all');
    return res.data;
  },
  deleteNotification: async (id) => {
    const res = await api.delete(`/notifications/${id}`);
    return res.data;
  },
  clearRead: async () => {
    const res = await api.delete('/notifications');
    return res.data;
  }
};

export const dashboardService = {
  getSummary: async () => {
    const res = await api.get('/dashboard/summary');
    return res.data;
  }
};

export const courseService = {
  getCourses: async (enrolledOnly = false) => {
    const res = await api.get('/courses', { params: { enrolled_only: enrolledOnly } });
    return res.data;
  },
  createCourse: async (data) => {
    const res = await api.post('/courses', data);
    return res.data;
  },
  enrollCourse: async (courseId) => {
    const res = await api.post(`/courses/${courseId}/enroll`);
    return res.data;
  }
};

export const eventService = {
  getEvents: async (params) => {
    const res = await api.get('/events', { params });
    return res.data;
  },
  createEvent: async (data) => {
    const res = await api.post('/events', data);
    return res.data;
  }
};

export const searchService = {
  searchCampus: async (query) => {
    const res = await api.get('/search', { params: { q: query } });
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
  getAnalytics: async () => {
    const res = await api.get('/maintenance/analytics');
    return res.data;
  },
  getAssets: async (params) => {
    const res = await api.get('/maintenance/assets', { params });
    return res.data;
  },
  getAssetById: async (assetId) => {
    const res = await api.get(`/maintenance/assets/${assetId}`);
    return res.data;
  },
  registerAsset: async (data) => {
    const res = await api.post('/maintenance/assets', data);
    return res.data;
  },
  addMaintenanceLog: async (assetId, data) => {
    const res = await api.post(`/maintenance/assets/${assetId}/logs`, data);
    return res.data;
  },
  getComplaints: async (params) => {
    const res = await api.get('/maintenance/complaints', { params });
    return res.data;
  },
  getComplaintByTicket: async (ticketId) => {
    const res = await api.get(`/maintenance/complaints/${ticketId}`);
    return res.data;
  },
  reportComplaint: async (data) => {
    const res = await api.post('/maintenance/complaints', data);
    return res.data;
  },
  updateComplaintStatus: async (ticketId, data) => {
    const res = await api.patch(`/maintenance/complaints/${ticketId}/status`, data);
    return res.data;
  },
  aiSuggest: async (data) => {
    const res = await api.post('/maintenance/ai/suggest', data);
    return res.data;
  }
};
