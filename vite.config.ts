import {fileURLToPath, URL} from 'node:url'

import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from "@tailwindcss/vite";
import {VitePWA} from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({mode}) => ({
    // 🌟 判斷：如果是本地部署 (development)，基底就是 '/backend-vue/'
    // 如果是正式上線 (production)，基底就是 '/Avenger/backend-vue/'
    base: mode === 'development' ? '/backend-vue/' : '/Avenger/backend-vue/',
    build: {
        outDir: 'dist/backend-vue',
    },
    plugins: [
        vue(),
        vueDevTools(),
        tailwindcss(),
        VitePWA({
            registerType: 'autoUpdate',
            injectRegister: 'auto',
            workbox: {
                // 快取所有靜態資源
                globPatterns: ['**/*.{js,css,html,ico,png,svg}']
            },
            manifest: {
                name: 'AvengerBot Dashboard',
                short_name: 'Avenger',
                description: 'AvengerBot Management System',
                theme_color: '#111827', // Tailwind dark color
                background_color: '#111827',
                display: 'standalone',
                start_url: mode === 'development' ? '/admin/' : '/Avenger/admin/',
                icons: [
                    {
                        src: 'logo.png', // 抓 public/logo.png
                        sizes: '512x512',
                        type: 'image/png'
                    }
                ]
            }
        })
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        },
    },
    server: {
        proxy: {
            // 將前端發出的 /api 請求，代理到 Laravel 開發伺服器
            '/api': {
                target: 'http://localhost:8000', // 請確認這裡是你 Laravel 本地伺服器的網址與 Port
                changeOrigin: true,
                secure: false,
            },
            // 將本地端開發時的圖片請求，也轉發給 Laravel 伺服器
            '/UploadPhoto': {
                target: 'http://localhost:8000',
                changeOrigin: true,
            }
        },
    },
}))
