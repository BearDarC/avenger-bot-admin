import {createRouter, createWebHistory} from 'vue-router'

import AppLayout from '@/layouts/AppLayout.vue'

const router = createRouter({
    // 🌟 動態讀取環境變數：本地為 '/'，線上為 '/Avenger/'
    history: createWebHistory(import.meta.env.VITE_ROUTER_BASE),
    routes: [
        {
            path: '/admin', // 🌟 將整個後台的外框設定在 /admin 底下
            component: AppLayout, // 使用 Layout 作為父層外框
            children: [
                {
                    path: '', // 當網址為 '/admin' 時
                    redirect: '/admin/login' // 🌟 直接導向到登入頁
                },
                {
                    path: '/admin/bosses', // 💡 移除斜線，讓它相對於父層
                    name: 'admin-bosses',
                    component: () => import('@/views/BossList.vue')
                },
                {
                    path: '/admin/heroes', // 💡 移除斜線，讓它相對於父層
                    name: 'admin-heroes',
                    component: () => import('@/views/HeroList.vue')
                },
                {
                    path: '/admin/typos',
                    name: 'admin-typos',
                    component: () => import('@/views/TypoStats.vue')
                }
            ]
        },
        {
            path: '/admin/login', // 🌟 將路徑修正為正確的 /admin/login
            name: 'admin-login',
            component: () => import('@/views/AdminLogin.vue')
        },
        {
            path: '/',
            redirect: '/admin' // 🌟 如果有人只輸入首頁，自動幫他導向後台
        }
    ]
})

router.beforeEach((to, from, next) => {
    const token = localStorage.getItem('adminToken')

    if (!token && to.path !== '/admin/login') {
        next('/admin/login') // 🌟 如果沒有 token 且目標不是登入頁，則強制導向登入頁
    } else if (token && to.path === '/admin/login') {
        // 🌟 如果已經登入，卻試圖前往登入頁，則導回後台英雄列表
        next('/admin/heroes')
    } else {
        next()
    }
})

export default router