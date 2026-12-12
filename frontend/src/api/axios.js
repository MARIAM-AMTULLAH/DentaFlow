import axios from "axios";
import { getToken, clearSession } from "../utils/auth";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: {
        "Content-Type": "application/json"
    }
});

// Attach the login token to every request
api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// If the session expired, send the user back to the login page
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isLogin = error.config?.url?.includes("/auth/login");

        if (error.response?.status === 401 && !isLogin) {
            clearSession();
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);

export default api;
