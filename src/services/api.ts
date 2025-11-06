import axios from 'axios';
import { AuthResponse, LoginCredentials, RegisterCredentials, Event, SwapRequest } from '../types';

const API_BASE_URL = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 second timeout
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token expiration and errors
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
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  register: async (credentials: RegisterCredentials): Promise<AuthResponse> => {
    const response = await api.post('/auth/register', credentials);
    return response.data;
  },

  getProfile: async (): Promise<any> => {
    const response = await api.get('/auth/profile');
    return response.data;
  },
};

export const eventsAPI = {
  getMyEvents: async (): Promise<Event[]> => {
    const response = await api.get('/events/my-events');
    return response.data;
  },

  createEvent: async (event: Omit<Event, 'id' | 'userId' | 'user'>): Promise<Event> => {
    const response = await api.post('/events/create', event);
    return response.data;
  },

  updateEvent: async (id: string, updates: Partial<Event>): Promise<Event> => {
    const response = await api.put(`/events/${id}`, updates);
    return response.data;
  },

  deleteEvent: async (id: string): Promise<void> => {
    await api.delete(`/events/${id}`);
  },
};

export const swapAPI = {
  getSwappableSlots: async (): Promise<Event[]> => {
    const response = await api.get('/swappable-slots');
    return response.data;
  },

  requestSwap: async (requestedSlotId: string, offeredSlotId: string): Promise<any> => {
    const response = await api.post('/swap-request', { 
      requestedSlotId, 
      offeredSlotId 
    });
    return response.data;
  },

  respondToSwap: async (requestId: string, accepted: boolean): Promise<any> => {
    const response = await api.put(`/swap-request/${requestId}/respond`, { accepted });
    return response.data;
  },

  getIncomingRequests: async (): Promise<any[]> => {
    const response = await api.get('/incoming-requests');
    return response.data;
  },

  getOutgoingRequests: async (): Promise<any[]> => {
    const response = await api.get('/outgoing-requests');
    return response.data;
  },
};

export default api;