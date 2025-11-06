import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: async (credentials: any) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  register: async (credentials: any) => {
    const response = await api.post('/auth/register', credentials);
    return response.data;
  },
};

export const eventsAPI = {
  getMyEvents: async (): Promise<any[]> => {
    const response = await api.get('/events');
    return response.data;
  },

  createEvent: async (event: any): Promise<any> => {
    const response = await api.post('/events', event);
    return response.data;
  },

  updateEvent: async (id: string, updates: any): Promise<any> => {
    const response = await api.put(`/events/${id}`, updates);
    return response.data;
  },

  deleteEvent: async (id: string): Promise<void> => {
    await api.delete(`/events/${id}`);
  },
};

export const swapAPI = {
  getSwappableSlots: async (): Promise<any[]> => {
    const response = await api.get('/swappable-slots');
    return response.data;
  },

  requestSwap: async (mySlotId: string, theirSlotId: string): Promise<any> => {
    const response = await api.post('/swap-request', { mySlotId, theirSlotId });
    return response.data;
  },

  respondToSwap: async (requestId: string, accepted: boolean): Promise<any> => {
    const response = await api.post(`/swap-response/${requestId}`, { accepted });
    return response.data;
  },

  getIncomingRequests: async (): Promise<any[]> => {
    const response = await api.get('/swap-requests/incoming');
    return response.data;
  },

  getOutgoingRequests: async (): Promise<any[]> => {
    const response = await api.get('/swap-requests/outgoing');
    return response.data;
  },
};

export default api;