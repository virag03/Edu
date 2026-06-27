import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Platform } from 'react-native';

// Replace with your computer's local IP when testing on a physical device
export const API_BASE = Platform.OS === 'web' 
  ? 'http://localhost:5000/api' 
  : 'http://192.168.1.6:5000/api';
export const SERVER_URL = API_BASE.replace('/api', '');

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const imageUrl = (path: string | null | undefined) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${SERVER_URL}${path}`;
};

export default api;
