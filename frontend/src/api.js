
import axios from 'axios';

// Backend API URL
const API_URL =
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create Axios instance
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json'
    },
    timeout: 15000
});

// Handle API response errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            console.error(
                'API Error:',
                error.response.status,
                error.response.data
            );
        } else if (error.request) {
            console.error(
                'Cannot connect to the backend. Check whether the server is running.'
            );
        } else {
            console.error('Request Error:', error.message);
        }

        return Promise.reject(error);
    }
);

export default api;
