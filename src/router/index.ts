import {createRouter, createWebHistory} from 'vue-router'

import AppLayout from '@/layouts/AppLayout.vue'

const router = createRouter({
    // 🌟 強制 Vue Router 忽略 Vite 的靜態資源 base，直接從網域根目錄 '/' 開始比對
    history: createWebHistory('/'),
    routes: [
        {
            path: '/',
            component: AppLayout, // 使用 Layout 作為父層外框
            children: [
                {
                    path: '', // 當網址為根目錄 '/' 時
                    redirect: 'heroes' // 自動導向到英雄名單
                },
                {
                    path: 'bosses', // 💡 移除斜線，讓它相對於父層
                    name: 'bosses',
                    component: () => import('@/views/BossList.vue')
                },
                {
                    path: 'heroes', // 💡 移除斜線，讓它相對於父層
                    name: 'heroes',
                    component: () => import('@/views/HeroList.vue')
                }
            ]
        },
        {
            path: '/admin',
            name: 'admin-login',
            component: () => import('@/views/AdminLogin.vue')
        },
    ]
})

router.beforeEach((to, from, next) => {
    const token = localStorage.getItem('adminToken')

    if (!token && to.path !== '/admin') {
        next('/admin') // 如果沒有 token 且目標不是登入頁，則導向登入頁
    } else if (token && to.path === '/admin') {
        // 如果已經登入，卻試圖前往登入頁，則導回首頁
        next('/')
    } else {
        next()
    }
})

export default router