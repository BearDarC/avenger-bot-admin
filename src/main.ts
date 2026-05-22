import {createApp} from 'vue'
import {createPinia} from 'pinia'

import App from './App.vue'
import router from './router'

// Tailwind CSS
import './assets/tailwind.css'
import Vue3Toastify, {type ToastContainerOptions} from 'vue3-toastify'
import 'vue3-toastify/dist/index.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.use(Vue3Toastify, {
    autoClose: 3000,
    position: 'top-center',
    theme: 'dark'
} as ToastContainerOptions)

app.mount('#app')
