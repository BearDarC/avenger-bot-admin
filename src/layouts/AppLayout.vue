<script setup lang="ts">
import {RouterView, RouterLink, useRouter} from 'vue-router'
import {toast} from "vue3-toastify";
import {ref} from "vue";

const router = useRouter()

// 控制側邊欄是否縮小的變數
const isCollapsed = ref(false)

const handleLogout = () => {
  // 1. 清除登入狀態 (Token)
  localStorage.removeItem('adminToken')
  toast('已登出系統！')
  // 2. 導向登入頁面
  router.push('/admin')
}
</script>

<template>
  <!-- 整個網站的科幻深色底底層，改為 flex 且限制不讓整個網頁捲動 (overflow-hidden) -->
  <div
      class="flex h-screen bg-slate-950 text-slate-300 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black font-sans selection:bg-cyan-500/30 overflow-hidden">

    <!-- 左側邊欄 (Sidebar) -->
    <aside
        :class="isCollapsed ? 'w-20' : 'w-64'"
        class="flex flex-col bg-slate-950/80 backdrop-blur-md border-r border-cyan-900/50 shadow-[4px_0_30px_rgba(8,145,178,0.15)] z-20 transition-[width] duration-300 ease-in-out shrink-0 relative">

      <!-- 展開/縮小側邊欄按鈕 (科幻浮動按鈕) -->
      <button @click="isCollapsed = !isCollapsed"
              class="absolute -right-3.5 top-7 w-7 h-7 flex items-center justify-center bg-slate-950 border border-cyan-500 text-cyan-400 rounded-full hover:bg-cyan-900 hover:text-cyan-300 hover:shadow-[0_0_10px_rgba(34,211,238,0.8)] transition-all z-50 focus:outline-none">
        <svg class="w-4 h-4 transform transition-transform duration-300" :class="isCollapsed ? 'rotate-180' : ''"
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
        </svg>
      </button>

      <!-- Logo 區塊 -->
      <div class="h-20 flex items-center border-b border-cyan-900/50 px-5">
        <RouterLink to="/" class="flex items-center group overflow-hidden w-full">
          <img src="/logo.png" alt="Logo"
               class="w-10 h-10 shrink-0 rounded-full object-cover ring-2 ring-cyan-500/50 group-hover:ring-cyan-400 group-hover:shadow-[0_0_15px_rgba(34,211,238,0.6)] transition-all duration-300"/>
          <span class="text-lg font-black text-cyan-400 tracking-wider group-hover:text-cyan-300 group-hover:drop-shadow-[0_0_10px_rgba(34,211,238,0.8)] whitespace-nowrap overflow-hidden transition-all duration-300"
                :class="isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[200px] opacity-100 ml-3'">
            機器人後台
          </span>
        </RouterLink>
      </div>

      <!-- 導覽選單 -->
      <nav class="flex-1 overflow-y-auto py-6 px-3 space-y-3 custom-scrollbar">
        <RouterLink to="/admin/bosses" title="Bosses 首領"
                    active-class="bg-cyan-950/50 text-cyan-300 shadow-[inset_0_0_20px_rgba(34,211,238,0.1)] border-cyan-400"
                    class="flex items-center px-3 py-3 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-950/30 hover:drop-shadow-[0_0_8px_rgba(34,211,238,0.6)] font-medium uppercase tracking-widest text-sm transition-all duration-300 border border-transparent">
          <span class="text-lg shrink-0 w-8 flex justify-center transition-transform group-hover:scale-110">👾</span>
          <span class="whitespace-nowrap overflow-hidden transition-all duration-300"
                :class="isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[150px] opacity-100 ml-2'">Bosses</span>
        </RouterLink>
        
        <RouterLink to="/admin/heroes" title="Heroes 英雄"
                    active-class="bg-cyan-950/50 text-cyan-300 shadow-[inset_0_0_20px_rgba(34,211,238,0.1)] border-cyan-400"
                    class="flex items-center px-3 py-3 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-950/30 hover:drop-shadow-[0_0_8px_rgba(34,211,238,0.6)] font-medium uppercase tracking-widest text-sm transition-all duration-300 border border-transparent">
          <span class="text-lg shrink-0 w-8 flex justify-center transition-transform group-hover:scale-110">🦸‍♂️</span>
          <span class="whitespace-nowrap overflow-hidden transition-all duration-300"
                :class="isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[150px] opacity-100 ml-2'">Heroes</span>
        </RouterLink>

        <RouterLink to="/admin/typos" title="Typos 錯字排行"
                    active-class="bg-cyan-950/50 text-cyan-300 shadow-[inset_0_0_20px_rgba(34,211,238,0.1)] border-cyan-400"
                    class="flex items-center px-3 py-3 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-950/30 hover:drop-shadow-[0_0_8px_rgba(34,211,238,0.6)] font-medium uppercase tracking-widest text-sm transition-all duration-300 border border-transparent">
          <span class="text-lg shrink-0 w-8 flex justify-center transition-transform group-hover:scale-110">✍️</span>
          <span class="whitespace-nowrap overflow-hidden transition-all duration-300"
                :class="isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[150px] opacity-100 ml-2'">Typos</span>
        </RouterLink>
      </nav>

      <!-- 登出按鈕區塊 -->
      <div class="p-4 border-t border-cyan-900/50">
        <button @click="handleLogout" title="登出系統"
                class="w-full flex items-center justify-center text-sm border border-red-500/50 text-red-400 py-3 px-3 rounded-lg hover:bg-red-500/10 hover:text-red-300 hover:border-red-400 transition-all duration-300 hover:shadow-[0_0_15px_rgba(239,68,68,0.4)] uppercase tracking-widest font-bold">
          <span class="text-lg shrink-0 w-8 flex justify-center transition-transform group-hover:scale-110">🚪</span>
          <span class="whitespace-nowrap overflow-hidden transition-all duration-300"
                :class="isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[150px] opacity-100 ml-2'">登出</span>
        </button>
      </div>
    </aside>

    <!-- 右側主要內容區塊 (捲動區) -->
    <main class="flex-1 overflow-y-auto custom-scrollbar relative">
      <div class="container mx-auto px-4 py-8 max-w-6xl">
        <RouterView/>
      </div>
    </main>
  </div>
</template>

<style scoped>
/* 美化側邊欄與主要內容的垂直滾動條 */
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(15, 23, 42, 0.2); /* 非常淡的 slate-950 */
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #334155; /* slate-700 */
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #06b6d4; /* cyan-500 */
}
</style>