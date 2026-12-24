
import axios from 'axios';

const API = axios.create({
  baseURL: 'https://medireminder-backend-6d5m.onrender.com/api/medicines'
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default API;
