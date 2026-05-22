import axios from 'axios';

// 建立一個 Axios 實例
const api = axios.create({
    // 因為有 Vite Proxy 設定，這裡可以直接使用 /api 作為相對路徑
    // 部署到正式環境時，可以透過 Vite 的環境變數 (import.meta.env) 來替換為正式主機的 URL
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    }
});

// 請求攔截器 (可以在這裡自動加上 Token)
api.interceptors.request.use(config => {
    // 改從 localStorage 讀取使用者手動輸入的 Token
    const token = localStorage.getItem('adminToken');
    if (token) {
        config.headers['X-Admin-Token'] = token;
    }
    return config;
}, error => {
    return Promise.reject(error);
});

// 回應攔截器 (可以在這裡統一處理錯誤，例如 401 未授權)

export default api;