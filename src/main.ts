import {createApp} from 'vue'
import {createPinia} from 'pinia'

import App from './App.vue'
import router from './router'

// Axios
import axios from 'axios'

// Tailwind CSS
import './assets/tailwind.css'
import Vue3Toastify, {type ToastContainerOptions} from 'vue3-toastify'
import 'vue3-toastify/dist/index.css'

const app = createApp(App)

// 🌟 動態設定 Axios 的 API 基底網址 (吃 .env 的設定)
axios.defaults.baseURL = import.meta.env.VITE_API_BASE_URL || '/api'

app.use(createPinia())
app.use(router)

app.use(Vue3Toastify, {
    autoClose: 3000,
    position: 'top-center',
    theme: 'dark'
} as ToastContainerOptions)

app.mount('#app')
