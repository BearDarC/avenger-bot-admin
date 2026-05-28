<script setup lang="ts">
import { onMounted, ref, watch, computed } from 'vue'
import { useTypos, type TypoGroup, type TrendItem } from '@/composables/useTypos'
import { toast } from 'vue3-toastify'

const {
  groups,
  stats,
  isLoadingGroups,
  isLoadingStats,
  errorMsg,
  fetchGroups,
  fetchStats,
  fetchUserStats,
  fetchTypoUsers,
} = useTypos()

const selectedGroupId = ref<string>('')
const selectedGroupName = ref<string>('')

// Date Range selection
const startDate = ref<string>('')
const endDate = ref<string>('')

// Slider presets (in days)
const presetDays = [7, 14, 30, 60, 90, 180, 365, 0]
const presetLabels = ['7天', '14天', '30天', '60天', '90天', '180天', '1年', '全部']
const sliderValue = ref(2) // Default to index 2 (30 days)

// Internal flag to prevent infinite watch loop
const isUpdatingFromSlider = ref(false)

const updateDatesFromSlider = () => {
  isUpdatingFromSlider.value = true
  const days = presetDays[sliderValue.value] ?? 0
  if (days === 0) {
    startDate.value = ''
    endDate.value = ''
  } else {
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - days + 1)

    // Format to local YYYY-MM-DD
    const formatLocalDate = (d: Date) => {
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }

    endDate.value = formatLocalDate(end)
    startDate.value = formatLocalDate(start)
  }
  isUpdatingFromSlider.value = false
}

// If slider index changes, adjust start/end dates
watch(sliderValue, () => {
  updateDatesFromSlider()
  triggerLoadStats()
})

// Watch dates. If changed manually, trigger API reload (and match slider if it matches preset)
watch([startDate, endDate], () => {
  if (isUpdatingFromSlider.value) return

  // Try to find if manual dates match any slider preset (only if both are filled or empty)
  if (!startDate.value && !endDate.value) {
    sliderValue.value = 7 // index for "All Time"
  } else {
    // Check if it matches a preset range
    const start = new Date(startDate.value)
    const end = new Date(endDate.value)
    const timeDiff = end.getTime() - start.getTime()
    const diffDays = Math.ceil(timeDiff / (1000 * 3600 * 24))

    const matchedIndex = presetDays.findIndex((days) => days === diffDays)
    if (matchedIndex !== -1) {
      sliderValue.value = matchedIndex
    }
  }

  triggerLoadStats()
})

const selectGroup = (group: TypoGroup) => {
  selectedGroupId.value = group.channel_id
  selectedGroupName.value = group.name
  triggerLoadStats()
}

const triggerLoadStats = () => {
  if (!selectedGroupId.value) return
  fetchStats(selectedGroupId.value, startDate.value, endDate.value)
}

// SVG Trend line chart configuration and data coordinates
const chartWidth = ref(800)
const chartHeight = 250
const chartPadding = { top: 20, right: 30, bottom: 40, left: 40 }

const chartData = computed(() => {
  if (!stats.value || !stats.value.trend || stats.value.trend.length === 0) {
    return []
  }
  return stats.value.trend
})

const maxTrendValue = computed(() => {
  if (chartData.value.length === 0) return 10
  const maxVal = Math.max(...chartData.value.map((item: TrendItem) => item.total))
  return maxVal === 0 ? 10 : maxVal
})

const yTicks = computed(() => {
  const max = maxTrendValue.value
  // Divide Y axis into 4 segments
  const step = Math.ceil(max / 4)
  return Array.from({ length: 5 }, (_, i) => i * step)
})

const trendPoints = computed(() => {
  const data = chartData.value
  if (data.length === 0) return []

  const w = chartWidth.value - chartPadding.left - chartPadding.right
  const h = chartHeight - chartPadding.top - chartPadding.bottom
  const maxVal = Math.max(...yTicks.value) // Use actual max tick

  return data.map((item: TrendItem, idx: number) => {
    // X position spread evenly
    const x = chartPadding.left + (idx / (data.length - 1 || 1)) * w
    // Y position (SVG is top-down, so invert)
    const y = chartHeight - chartPadding.bottom - (item.total / maxVal) * h
    return { x, y, item, index: idx }
  })
})

// SVG Paths
const linePath = computed(() => {
  const points = trendPoints.value
  if (points.length === 0) return ''
  return points.map((p: any, idx: number) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
})

const areaPath = computed(() => {
  const points = trendPoints.value
  if (points.length === 0) return ''
  const firstPoint = points[0]
  const lastPoint = points[points.length - 1]
  if (!firstPoint || !lastPoint) return ''
  const baselineY = chartHeight - chartPadding.bottom
  const startPoint = `M ${firstPoint.x} ${baselineY}`
  const path = points.map((p: any) => `L ${p.x} ${p.y}`).join(' ')
  const endPoint = `L ${lastPoint.x} ${baselineY} Z`
  return `${startPoint} ${path} ${endPoint}`
})

// Interactive state for SVG chart tooltip
const hoveredPoint = ref<{ x: number; y: number; date: string; total: number } | null>(null)

const handleMouseMove = (e: MouseEvent, container: HTMLDivElement) => {
  if (trendPoints.value.length === 0) return
  const rect = container.getBoundingClientRect()
  const mouseX = e.clientX - rect.left

  // Find closest point by X coordinate
  const closest = trendPoints.value.reduce((prev: any, curr: any) => {
    return Math.abs(curr.x - mouseX) < Math.abs(prev.x - mouseX) ? curr : prev
  })

  if (closest) {
    hoveredPoint.value = {
      x: closest.x,
      y: closest.y,
      date: closest.item.date,
      total: closest.item.total,
    }
  }
}

const handleMouseLeave = () => {
  hoveredPoint.value = null
}

// Check if X labels should be thinned down if there are many dates
const formatXLabel = (dateStr: string, index: number) => {
  const data = chartData.value
  if (data.length > 15) {
    // Show every 3rd or 4th label to prevent overlap
    const step = Math.ceil(data.length / 6)
    if (index % step !== 0 && index !== data.length - 1) {
      return ''
    }
  }
  // Return MM/DD format
  const parts = dateStr.split('-')
  return parts.length >= 3 ? `${parts[1]}/${parts[2]}` : dateStr
}

// Modal state for user specific typo details
const isUserModalOpen = ref(false)
const selectedUser = ref<{ id: number; name: string } | null>(null)
const userStats = ref<{ user_name: string; typos: any[] } | null>(null)
const isLoadingUserStats = ref(false)

const showUserDetail = async (user: any) => {
  selectedUser.value = { id: user.user_id, name: user.name }
  isUserModalOpen.value = true
  isLoadingUserStats.value = true
  userStats.value = null
  try {
    const data = await fetchUserStats(
      selectedGroupId.value,
      user.user_id,
      startDate.value,
      endDate.value,
    )
    userStats.value = data
  } catch (error) {
    toast.error('載入玩家錯字詳情失敗')
    console.error(error)
    isUserModalOpen.value = false
  } finally {
    isLoadingUserStats.value = false
  }
}

// Modal state for typo specific details (who made this typo)
const isTypoModalOpen = ref(false)
const selectedTypo = ref<{ id: number; wrong: string; correct: string } | null>(null)
const typoUsers = ref<{ wrong: string; correct: string; users: any[] } | null>(null)
const isLoadingTypoUsers = ref(false)

const showTypoDetail = async (typo: any) => {
  selectedTypo.value = { id: typo.typo_id, wrong: typo.wrong, correct: typo.correct }
  isTypoModalOpen.value = true
  isLoadingTypoUsers.value = true
  typoUsers.value = null
  try {
    const data = await fetchTypoUsers(
      selectedGroupId.value,
      typo.typo_id,
      startDate.value,
      endDate.value,
    )
    typoUsers.value = data
  } catch (error) {
    toast.error('載入錯字統計詳情失敗')
    console.error(error)
    isTypoModalOpen.value = false
  } finally {
    isLoadingTypoUsers.value = false
  }
}

onMounted(async () => {
  updateDatesFromSlider() // Initialize default dates
  await fetchGroups()

  const firstGroup = groups.value[0]
  if (firstGroup) {
    // Select first group by default
    selectGroup(firstGroup)
  }
})
</script>

<template>
  <div class="max-w-5xl mx-auto p-4 sm:p-6 mt-4">
    <!-- 頁面標題與小點點裝飾 -->
    <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
      <div>
        <h2
          class="text-xl sm:text-2xl font-black text-cyan-400 tracking-wider flex items-center gap-2 sm:gap-3"
        >
          <span
            class="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee] animate-pulse shrink-0"
          ></span>
          錯字排行與趨勢分析
        </h2>
        <p class="text-[10px] sm:text-xs text-slate-500 font-mono mt-1">
          TYPO STATISTICS & LEADERBOARD
        </p>
      </div>

      <button
        @click="fetchGroups"
        :disabled="isLoadingGroups"
        class="w-full sm:w-auto flex justify-center items-center text-xs font-mono border border-cyan-800/80 hover:border-cyan-500 bg-slate-900/50 text-cyan-400 py-2.5 sm:py-1.5 px-4 rounded-lg hover:shadow-[0_0_10px_rgba(34,211,238,0.2)] transition-all"
      >
        {{ isLoadingGroups ? '更新中...' : '🔄 重新整理' }}
      </button>
    </div>

    <!-- 錯誤顯示 -->
    <div
      v-if="errorMsg"
      class="mb-6 p-4 bg-red-950/20 border border-red-900/50 rounded-xl text-red-400 font-medium flex items-center gap-3"
    >
      <span>⚠️</span> {{ errorMsg }}
    </div>

    <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
      <!-- 左側欄：群組列表 (有的個，列出列表顯示) -->
      <div class="md:col-span-1 flex flex-col space-y-4">
        <div
          class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-4 shadow-xl"
        >
          <h3
            class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2"
          >
            <span class="whitespace-nowrap">🔊 監聽中的群組</span>
            <span
              class="bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded text-[10px] font-mono whitespace-nowrap"
            >
              {{ groups.length }} Enabled
            </span>
          </h3>

          <div v-if="isLoadingGroups" class="py-10 text-center">
            <div
              class="w-6 h-6 border-2 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-2"
            ></div>
            <span class="text-xs text-slate-500 font-mono">LOADING GROUPS...</span>
          </div>

          <div v-else-if="groups.length === 0" class="py-10 text-center text-slate-500">
            <p class="text-sm">暫無啟用的群組</p>
            <p class="text-[10px] mt-1">請在 typo_listen_groups 資料庫啟用監聽</p>
          </div>

          <div v-else class="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
            <button
              v-for="group in groups"
              :key="group.id"
              @click="selectGroup(group)"
              :class="
                selectedGroupId === group.channel_id
                  ? 'bg-cyan-950/30 border-cyan-500/50 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.05)]'
                  : 'bg-slate-800/30 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              "
              class="w-full text-left p-3 rounded-xl border transition-all flex flex-col group"
            >
              <span
                class="text-sm font-bold truncate group-hover:translate-x-0.5 transition-transform"
                >{{ group.name }}</span
              >
              <span class="text-[10px] font-mono text-slate-600 mt-1 truncate">{{
                group.channel_id
              }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 右側欄：圖表與統計資料 (然後出現圖表) -->
      <div class="md:col-span-3 flex flex-col space-y-6">
        <!-- 當未選定群組時 -->
        <div
          v-if="!selectedGroupId"
          class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-16 text-center shadow-xl"
        >
          <span class="text-5xl mb-4 block opacity-30">📊</span>
          <h3 class="text-lg font-bold text-slate-400">請從左側選擇一個群組</h3>
          <p class="text-xs text-slate-600 mt-2 font-mono">
            Select a group to display statistics and analysis
          </p>
        </div>

        <!-- 正常載入圖表 & 資料 -->
        <template v-else>
          <!-- 時間區間控制器 (時間拉條區間，找取區間中的資料) -->
          <div
            class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-5 shadow-xl space-y-4"
          >
            <!-- 日期範圍與拉條標題 -->
            <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <h3 class="text-sm font-bold text-slate-300 flex items-center gap-2">
                📅 查詢區間設定
                <span class="text-xs font-mono text-cyan-400 bg-cyan-900/20 px-2 py-0.5 rounded">
                  {{ presetLabels[sliderValue] }}
                </span>
              </h3>

              <!-- 日期選擇器 -->
              <div
                class="flex flex-col sm:flex-row sm:items-center gap-2 text-xs font-mono w-full sm:w-auto"
              >
                <input
                  type="date"
                  v-model="startDate"
                  class="w-full sm:w-auto bg-slate-950/60 border border-slate-800 rounded px-2.5 py-2 sm:py-1.5 text-slate-300 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                <span class="text-slate-600 hidden sm:block shrink-0">~</span>
                <input
                  type="date"
                  v-model="endDate"
                  class="w-full sm:w-auto bg-slate-950/60 border border-slate-800 rounded px-2.5 py-2 sm:py-1.5 text-slate-300 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
            </div>

            <!-- 時間拉條區間 (Range Slider) -->
            <div class="pt-2 px-2 pb-1 relative">
              <input
                type="range"
                min="0"
                :max="presetDays.length - 1"
                step="1"
                v-model.number="sliderValue"
                class="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 focus:outline-none"
              />

              <!-- 刻度標籤 -->
              <div class="flex justify-between text-[11px] font-mono text-slate-500 mt-2.5 px-0.5">
                <span
                  v-for="(lbl, idx) in presetLabels"
                  :key="idx"
                  :class="sliderValue === idx ? 'text-cyan-400 font-bold' : ''"
                  class="transition-colors"
                >
                  {{ lbl }}
                </span>
              </div>
            </div>
          </div>

          <!-- 讀取狀態 -->
          <div
            v-if="isLoadingStats"
            class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-20 text-center shadow-xl"
          >
            <div
              class="w-10 h-10 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]"
            ></div>
            <span class="text-cyan-400 font-mono tracking-widest animate-pulse text-sm"
              >CALCULATING METRICS...</span
            >
          </div>

          <!-- 載入失敗/無資料 -->
          <div
            v-else-if="!stats"
            class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-16 text-center shadow-xl text-slate-500"
          >
            <p>無效的數據回應</p>
          </div>

          <div
            v-else-if="stats.summary.total_typos === 0"
            class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-20 text-center shadow-xl"
          >
            <span class="text-5xl mb-4 block grayscale opacity-20">🍃</span>
            <p class="text-lg font-bold text-slate-400 tracking-wider">區間內查無任何錯字紀錄</p>
            <p class="text-xs text-slate-600 mt-2 font-mono">
              {{ startDate || '開始' }} ~ {{ endDate || '今天' }}
            </p>
          </div>

          <!-- 主數據看板 & 圖表展示 -->
          <template v-else>
            <!-- 數據看板 (各種資料卡片) -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div
                class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-4 shadow-lg hover:border-cyan-500/30 transition-all group flex sm:flex-col items-center sm:items-start justify-between sm:justify-start"
              >
                <div class="text-xs font-mono text-slate-500 uppercase">
                  總錯字次數 <span class="hidden sm:inline">(TOTAL TYPOS)</span>
                </div>
                <div
                  class="text-2xl sm:text-3xl font-black text-cyan-400 mt-0 sm:mt-1 font-mono tracking-wider group-hover:text-cyan-300 transition-colors"
                >
                  {{ stats.summary.total_typos }}
                </div>
              </div>
              <div
                class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-4 shadow-lg hover:border-cyan-500/30 transition-all group flex sm:flex-col items-center sm:items-start justify-between sm:justify-start"
              >
                <div class="text-xs font-mono text-slate-500 uppercase">
                  犯錯人數 <span class="hidden sm:inline">(PLAYERS)</span>
                </div>
                <div
                  class="text-2xl sm:text-3xl font-black text-cyan-400 mt-0 sm:mt-1 font-mono tracking-wider group-hover:text-cyan-300 transition-colors"
                >
                  {{ stats.summary.distinct_users }}
                </div>
              </div>
              <div
                class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-4 shadow-lg hover:border-cyan-500/30 transition-all group flex sm:flex-col items-center sm:items-start justify-between sm:justify-start"
              >
                <div class="text-xs font-mono text-slate-500 uppercase">
                  錯字種類 <span class="hidden sm:inline">(UNIQUE WORDS)</span>
                </div>
                <div
                  class="text-2xl sm:text-3xl font-black text-cyan-400 mt-0 sm:mt-1 font-mono tracking-wider group-hover:text-cyan-300 transition-colors"
                >
                  {{ stats.summary.distinct_typos }}
                </div>
              </div>
            </div>

            <!-- 趨勢分析圖表 (Trend Chart) -->
            <div
              class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-5 shadow-xl relative overflow-hidden"
            >
              <h4
                class="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                錯字發生趨勢 (Trend Timeline)
              </h4>

              <div
                class="relative w-full h-[250px]"
                ref="chartContainer"
                @mousemove="handleMouseMove($event, $refs.chartContainer as HTMLDivElement)"
                @mouseleave="handleMouseLeave"
              >
                <!-- SVG 線圖 -->
                <svg
                  :viewBox="`0 0 ${chartWidth} ${chartHeight}`"
                  width="100%"
                  height="100%"
                  class="overflow-visible font-mono"
                >
                  <defs>
                    <!-- 漸層填滿定義 -->
                    <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.3" />
                      <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.0" />
                    </linearGradient>
                    <!-- 折線發光濾鏡 -->
                    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>

                  <!-- 橫向網格線 (Y 軸) -->
                  <g class="stroke-slate-800/60" stroke-width="1">
                    <line
                      v-for="tick in yTicks"
                      :key="tick"
                      :x1="chartPadding.left"
                      :y1="
                        chartHeight -
                        chartPadding.bottom -
                        (tick / Math.max(...yTicks)) *
                          (chartHeight - chartPadding.top - chartPadding.bottom)
                      "
                      :x2="chartWidth - chartPadding.right"
                      :y2="
                        chartHeight -
                        chartPadding.bottom -
                        (tick / Math.max(...yTicks)) *
                          (chartHeight - chartPadding.top - chartPadding.bottom)
                      "
                    />
                  </g>

                  <!-- Y 軸標籤 -->
                  <g class="fill-slate-500 text-[10px]" text-anchor="end">
                    <text
                      v-for="tick in yTicks"
                      :key="tick"
                      :x="chartPadding.left - 8"
                      :y="
                        chartHeight -
                        chartPadding.bottom -
                        (tick / Math.max(...yTicks)) *
                          (chartHeight - chartPadding.top - chartPadding.bottom) +
                        3
                      "
                    >
                      {{ tick }}
                    </text>
                  </g>

                  <!-- 折線區間填充 -->
                  <path v-if="areaPath" :d="areaPath" fill="url(#areaGradient)" />

                  <!-- 折線主體 -->
                  <path
                    v-if="linePath"
                    :d="linePath"
                    fill="none"
                    stroke="#06b6d4"
                    stroke-width="2.5"
                    filter="url(#glow)"
                    stroke-linecap="round"
                  />

                  <!-- X 軸標籤 -->
                  <g class="fill-slate-500 text-[10px]" text-anchor="middle">
                    <text
                      v-for="(p, idx) in trendPoints"
                      :key="idx"
                      :x="p.x"
                      :y="chartHeight - chartPadding.bottom + 16"
                    >
                      {{ formatXLabel(p.item.date, idx) }}
                    </text>
                  </g>

                  <!-- 節點圓點點 -->
                  <g v-if="trendPoints.length <= 31">
                    <circle
                      v-for="(p, idx) in trendPoints"
                      :key="idx"
                      :cx="p.x"
                      :cy="p.y"
                      r="3.5"
                      fill="#0f172a"
                      stroke="#22d3ee"
                      stroke-width="2"
                    />
                  </g>

                  <!-- 當前 Hover 點輔助線 -->
                  <line
                    v-if="hoveredPoint"
                    :x1="hoveredPoint.x"
                    :y1="chartPadding.top"
                    :x2="hoveredPoint.x"
                    :y2="chartHeight - chartPadding.bottom"
                    stroke="#06b6d4"
                    stroke-dasharray="3,3"
                    stroke-width="1.5"
                  />

                  <!-- 當前 Hover 點放大點點 -->
                  <circle
                    v-if="hoveredPoint"
                    :cx="hoveredPoint.x"
                    :cy="hoveredPoint.y"
                    r="6"
                    fill="#22d3ee"
                    stroke="#ffffff"
                    stroke-width="2"
                    class="shadow-lg shadow-cyan-500"
                  />
                </svg>

                <!-- Tooltip 浮動對話盒 -->
                <div
                  v-if="hoveredPoint"
                  :style="{ left: `${hoveredPoint.x - 60}px`, top: `${hoveredPoint.y - 65}px` }"
                  class="absolute bg-slate-950/90 border border-cyan-500 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg shadow-xl shadow-black pointer-events-none z-10 font-mono flex flex-col items-center min-w-[120px] transition-all duration-75"
                >
                  <span class="text-[10px] text-slate-500">{{ hoveredPoint.date }}</span>
                  <span class="font-bold text-cyan-400 mt-0.5"
                    >{{ hoveredPoint.total }} 次錯字</span
                  >
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <!-- 錯字排行榜 (熱門易錯字) -->
              <div
                class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-5 shadow-xl"
              >
                <h4
                  class="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                  熱門易錯字 (Top Typos)
                </h4>

                <div
                  v-if="stats.typo_ranking.length === 0"
                  class="py-8 text-center text-slate-600 text-xs font-mono"
                >
                  NO RECORDS FOUND
                </div>

                <div v-else class="space-y-4">
                  <div
                    v-for="(typo, idx) in stats.typo_ranking"
                    :key="typo.typo_id"
                    @click="showTypoDetail(typo)"
                    class="flex flex-col bg-slate-950/30 p-2.5 rounded-xl border border-slate-850 hover:border-cyan-500/20 hover:bg-cyan-950/10 transition-colors cursor-pointer group/typo"
                    title="點擊查看誰錯了這個字"
                  >
                    <div class="flex justify-between items-center text-xs mb-1">
                      <div class="flex items-center gap-2 font-bold text-slate-200">
                        <span class="w-4 text-slate-600 font-mono">{{ idx + 1 }}.</span>
                        <span
                          class="bg-red-950/50 text-red-400 border border-red-900/40 px-1.5 py-0.5 rounded"
                          >{{ typo.wrong }}</span
                        >
                        <span class="text-slate-500">➡️</span>
                        <span
                          class="bg-green-950/50 text-green-400 border border-green-900/40 px-1.5 py-0.5 rounded"
                          >{{ typo.correct }}</span
                        >
                      </div>
                      <span
                        class="font-mono font-bold text-cyan-400 bg-cyan-950/40 px-2 py-0.5 rounded-md"
                      >
                        {{ typo.total }} 次
                      </span>
                    </div>
                    <!-- 比例長條 -->
                    <div class="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        class="h-full bg-gradient-to-r from-red-500/70 to-cyan-500/70 rounded-full"
                        :style="{
                          width: `${(typo.total / (stats.typo_ranking[0]?.total || 1)) * 100}%`,
                        }"
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 錯字大王排行榜 -->
              <div
                class="bg-slate-900/60 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-5 shadow-xl"
              >
                <h4
                  class="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                  錯字大王排行 (Leaderboard)
                </h4>

                <div
                  v-if="stats.user_ranking.length === 0"
                  class="py-8 text-center text-slate-600 text-xs font-mono"
                >
                  NO RECORDS FOUND
                </div>

                <div v-else class="space-y-4">
                  <div
                    v-for="(user, idx) in stats.user_ranking"
                    :key="user.user_id"
                    @click="showUserDetail(user)"
                    class="flex items-center gap-3 bg-slate-950/30 p-2.5 rounded-xl border border-slate-850 hover:border-cyan-500/20 hover:bg-cyan-950/10 transition-colors cursor-pointer group/user"
                    title="點擊查看詳細錯字"
                  >
                    <!-- 名次徽章 -->
                    <div
                      class="w-7 h-7 rounded-full flex items-center justify-center font-black text-sm shrink-0 border"
                      :class="{
                        'bg-yellow-500/20 text-yellow-400 border-yellow-500/50 shadow-[0_0_8px_rgba(234,179,8,0.2)]':
                          idx === 0,
                        'bg-slate-300/20 text-slate-300 border-slate-400/50': idx === 1,
                        'bg-amber-700/20 text-amber-500 border-amber-600/50': idx === 2,
                        'bg-slate-800/40 text-slate-500 border-slate-700/50 font-mono': idx > 2,
                      }"
                    >
                      {{ idx + 1 }}
                    </div>

                    <!-- 玩家名稱與比例條 -->
                    <div class="flex-1 min-w-0">
                      <div
                        class="flex justify-between items-center text-xs mb-1 font-bold text-slate-200"
                      >
                        <span class="truncate group-hover/user:text-cyan-300 transition-colors">{{
                          user.name
                        }}</span>
                        <span
                          class="font-mono text-cyan-400 bg-cyan-950/40 px-2 py-0.5 rounded-md flex items-center gap-1 group-hover/user:bg-cyan-500 group-hover/user:text-slate-900 transition-all"
                        >
                          {{ user.total }} 次 <span class="text-[9px] opacity-75">🔍</span>
                        </span>
                      </div>
                      <div class="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div
                          class="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 rounded-full"
                          :style="{
                            width: `${(user.total / (stats.user_ranking[0]?.total || 1)) * 100}%`,
                          }"
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </template>
      </div>
    </div>
  </div>

  <!-- 玩家錯字明細 Modal -->
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="isUserModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      >
        <div
          class="w-full max-w-lg bg-slate-900/85 backdrop-blur-xl border border-cyan-700/50 rounded-2xl shadow-2xl shadow-cyan-500/10 flex flex-col max-h-[80vh]"
        >
          <!-- Header -->
          <div class="flex justify-between items-center p-4 border-b border-slate-800 shrink-0">
            <h3
              class="text-md font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-3"
            >
              <span class="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
              {{ selectedUser?.name }} 錯字分析報告
            </h3>
            <button
              @click="isUserModalOpen = false"
              class="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-cyan-400 hover:bg-slate-800 rounded-full transition-colors"
            >
              ✕
            </button>
          </div>

          <!-- Content -->
          <div class="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4">
            <div class="text-xs font-mono text-slate-500 mb-2">
              時間區間：{{ startDate || '最初' }} ~ {{ endDate || '今天' }}
            </div>

            <div v-if="isLoadingUserStats" class="py-12 text-center">
              <div
                class="w-8 h-8 border-3 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3"
              ></div>
              <span class="text-xs text-slate-500 font-mono">LOADING DETAILED REPORT...</span>
            </div>

            <div
              v-else-if="!userStats || userStats.typos.length === 0"
              class="py-12 text-center text-slate-500"
            >
              <p>該時間區間內查無詳細錯字紀錄</p>
            </div>

            <div v-else class="space-y-3.5 flex-1 pr-1">
              <div
                v-for="(typo, idx) in userStats.typos"
                :key="typo.typo_id"
                class="bg-slate-950/40 p-3 rounded-xl border border-slate-800 flex flex-col"
              >
                <div class="flex justify-between items-center text-xs mb-1.5">
                  <div class="flex items-center gap-1.5 font-bold">
                    <span class="text-slate-600 font-mono text-[10px]">{{ idx + 1 }}.</span>
                    <span
                      class="bg-red-950/40 text-red-400 border border-red-900/30 px-1.5 py-0.5 rounded"
                      >{{ typo.wrong }}</span
                    >
                    <span class="text-slate-600">➡️</span>
                    <span
                      class="bg-green-950/40 text-green-400 border border-green-900/30 px-1.5 py-0.5 rounded"
                      >{{ typo.correct }}</span
                    >
                  </div>
                  <span class="font-mono font-bold text-cyan-400"> {{ typo.total }} 次 </span>
                </div>
                <div class="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                  <div
                    class="h-full bg-gradient-to-r from-red-500/50 to-cyan-500/50 rounded-full"
                    :style="{ width: `${(typo.total / (userStats.typos[0]?.total || 1)) * 100}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="p-4 border-t border-slate-800 shrink-0 flex justify-end">
            <button
              @click="isUserModalOpen = false"
              class="bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-bold py-2 px-6 rounded-lg border border-slate-700 transition-all text-xs tracking-wider"
            >
              關閉報告
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 錯字玩家明細 Modal -->
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="isTypoModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      >
        <div
          class="w-full max-w-lg bg-slate-900/85 backdrop-blur-xl border border-cyan-700/50 rounded-2xl shadow-2xl shadow-cyan-500/10 flex flex-col max-h-[80vh]"
        >
          <!-- Header -->
          <div class="flex justify-between items-center p-4 border-b border-slate-800 shrink-0">
            <h3
              class="text-md font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-3"
            >
              <span class="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
              {{ selectedTypo?.wrong }} ➡️ {{ selectedTypo?.correct }} 錯字玩家清單
            </h3>
            <button
              @click="isTypoModalOpen = false"
              class="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-cyan-400 hover:bg-slate-800 rounded-full transition-colors"
            >
              ✕
            </button>
          </div>

          <!-- Content -->
          <div class="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4">
            <div class="text-xs font-mono text-slate-500 mb-2">
              時間區間：{{ startDate || '最初' }} ~ {{ endDate || '今天' }}
            </div>

            <div v-if="isLoadingTypoUsers" class="py-12 text-center">
              <div
                class="w-8 h-8 border-3 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3"
              ></div>
              <span class="text-xs text-slate-500 font-mono">LOADING DETAILED REPORT...</span>
            </div>

            <div
              v-else-if="!typoUsers || typoUsers.users.length === 0"
              class="py-12 text-center text-slate-500"
            >
              <p>該時間區間內查無詳細玩家紀錄</p>
            </div>

            <div v-else class="space-y-3.5 flex-1 pr-1">
              <div
                v-for="(user, idx) in typoUsers.users"
                :key="user.user_id"
                class="bg-slate-950/40 p-3 rounded-xl border border-slate-800 flex flex-col"
              >
                <div class="flex justify-between items-center text-xs mb-1.5">
                  <div class="flex items-center gap-1.5 font-bold">
                    <span class="text-slate-600 font-mono text-[10px]">{{ idx + 1 }}.</span>
                    <span class="text-slate-300 truncate">{{ user.name }}</span>
                  </div>
                  <span class="font-mono font-bold text-cyan-400"> {{ user.total }} 次 </span>
                </div>
                <div class="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                  <div
                    class="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 rounded-full"
                    :style="{ width: `${(user.total / (typoUsers.users[0]?.total || 1)) * 100}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="p-4 border-t border-slate-800 shrink-0 flex justify-end">
            <button
              @click="isTypoModalOpen = false"
              class="bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-bold py-2 px-6 rounded-lg border border-slate-700 transition-all text-xs tracking-wider"
            >
              關閉清單
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 美化群組滾動條 */
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(15, 23, 42, 0.2);
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #1e293b;
  /* slate-800 */
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #06b6d4;
  /* cyan-500 */
}
</style>
