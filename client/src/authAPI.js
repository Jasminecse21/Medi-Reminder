
import axios from 'axios';

const authAPI = axios.create({
  baseURL: 'https://medireminder-backend-6d5m.onrender.com/api/auth'
});

export default authAPI;
