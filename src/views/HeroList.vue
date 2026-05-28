<script setup lang="ts">
import { onMounted, computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useHeroes } from '@/composables/useHeroes'
import { toast } from 'vue3-toastify'

const {
  heroes,
  heroLevels,
  isLoading,
  errorMessage,
  fetchHeroes,
  fetchHeroesLevels,
  getHero,
  createHero,
  deleteHero,
  updateHeroLevels,
  updateHero,
  uploadHeroImage,
  deleteHeroImage,
} = useHeroes()

// 控制泡泡視窗 (Modal) 的開關
const isLevelsModalOpen = ref(false)
const editableLevels = ref<any[]>([])

const isCreateModalOpen = ref(false)
const newHeroName = ref('')
const isCreating = ref(false)

// 控制刪除英雄 Modal 的開關與資料
const isDeleteModalOpen = ref(false)
const heroToDelete = ref<any>(null)
const isDeleting = ref(false)

const promptDeleteHero = (hero: any) => {
  heroToDelete.value = hero
  isDeleteModalOpen.value = true
}

const confirmDeleteHero = async () => {
  if (!heroToDelete.value) return
  isDeleting.value = true
  try {
    await deleteHero(heroToDelete.value.id)
    toast.success(`已將 [${heroToDelete.value.name}] 從資料庫永久刪除`)
    isDeleteModalOpen.value = false
    heroToDelete.value = null
  } catch (error) {
    toast.error('刪除失敗，請檢查連線或權限')
    console.error(error)
  } finally {
    isDeleting.value = false
  }
}

// 控制編輯英雄 Modal 的開關與資料
const isEditModalOpen = ref(false)
const editingHero = ref<any>({})
const isSavingEdit = ref(false)

// 英雄相關影像庫 (Gallery) 變數
const galleryInput = ref<HTMLInputElement | null>(null)
const galleryImages = ref<any[]>([]) // 從資料庫讀取已存在的影像
const newGalleryFiles = ref<{ file: File; preview: string }[]>([]) // 準備上傳的新影像

const promptEditHero = async (hero: any) => {
  // 1. 先用列表現有的基本資料墊檔，讓 Modal 瞬間打開不卡頓
  editingHero.value = { ...hero }
  galleryImages.value = [] // 先清空舊圖避免殘留
  newGalleryFiles.value = []
  isEditModalOpen.value = true

  // 2. 背景非同步去抓取該英雄的「所有圖片」等詳細資料
  try {
    // 去打 Laravel 的 show 方法
    const fullHeroData = await getHero(hero.id)

    // 將回傳的全部圖片陣列，塞給畫面的影像庫變數
    galleryImages.value = fullHeroData.gallery_images || []
  } catch (error) {
    toast.error('無法取得該英雄的完整影像庫資料')
    console.error(error)
  }
}

const handleGallerySelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files) {
    Array.from(target.files).forEach((file) => {
      newGalleryFiles.value.push({
        file,
        preview: URL.createObjectURL(file),
      })
    })
  }
  // 重置 input，讓下次能選取相同名稱的檔案
  if (galleryInput.value) galleryInput.value.value = ''
}

const removeNewGalleryImage = (index: number) => {
  newGalleryFiles.value.splice(index, 1)
}

// 控制刪除單張影像 Modal 的開關與資料
const isDeleteImageModalOpen = ref(false)
const imageToDelete = ref<number | null>(null)
const isDeletingImage = ref(false)

const promptDeleteGalleryImage = (imageId: number) => {
  imageToDelete.value = imageId
  isDeleteImageModalOpen.value = true
}

const confirmDeleteGalleryImage = async () => {
  if (imageToDelete.value === null) return
  isDeletingImage.value = true
  try {
    // 呼叫刪除 API 刪除指定的單張照片
    await deleteHeroImage(imageToDelete.value)
    // 成功後將圖片從畫面上的陣列中濾除
    galleryImages.value = galleryImages.value.filter((img) => img.id !== imageToDelete.value)
    toast.success('影像已刪除')
    isDeleteImageModalOpen.value = false
    imageToDelete.value = null
  } catch (error) {
    toast.error('影像刪除失敗')
    console.error(error)
  } finally {
    isDeletingImage.value = false
  }
}

const handleEditHero = async () => {
  if (!editingHero.value.name?.trim()) {
    toast.warning('英雄名稱不能為空')
    return
  }
  isSavingEdit.value = true
  try {
    await updateHero(editingHero.value.id, { name: editingHero.value.name.trim() })

    // 處理多圖上傳
    if (newGalleryFiles.value.length > 0) {
      for (const newImg of newGalleryFiles.value) {
        await uploadHeroImage(editingHero.value.id, newImg.file)
      }
    }
    toast.success('資料更新成功！')
    // 🌟 不關閉 Modal，改為重新抓取該英雄的最新圖片來刷新畫面
    const fullHeroData = await getHero(editingHero.value.id)
    galleryImages.value = fullHeroData.gallery_images || []
    newGalleryFiles.value = [] // 清空剛剛上傳的待傳圖片
    await fetchHeroes()
  } catch (error) {
    toast.error('更新失敗，請檢查 Console')
    console.error(error)
  } finally {
    isSavingEdit.value = false
  }
}

// 透過 computed 動態綁定 API 抓取到的 bossLevels
const levelStats = computed(() => {
  return (heroLevels.value || []).map((heroLevel) => ({
    level: heroLevel.id,
    hp: heroLevel.health,
    exp: heroLevel.exp,
    atk: heroLevel.attack,
    def: heroLevel.defense,
  }))
})

// 當 Modal 打開時，深度複製一份 levelStats 來編輯，避免直接污染原資料
watch(isLevelsModalOpen, (isOpen) => {
  if (isOpen) {
    // 使用 structuredClone 是比 JSON.parse(JSON.stringify(...)) 更現代、效能更好的深度複製方法
    editableLevels.value = structuredClone(levelStats.value)
  }
})

const handleCreateHero = async () => {
  if (!newHeroName.value.trim()) {
    toast.warning('請輸入英雄名稱')
    isCreating.value = false
    return
  }

  isCreating.value = true
  try {
    await createHero({ name: newHeroName.value.trim() })
    toast.success('英雄新增成功')
    isCreateModalOpen.value = false
    newHeroName.value = ''
    await fetchHeroes()
  } catch (error) {
    toast.error('新增失敗，請檢查 Console 錯誤訊息')
    console.error(error)
  } finally {
    isCreating.value = false
  }
}

const handleSaveChanges = async () => {
  try {
    // 呼叫 composable 中的方法來打 API 更新
    await updateHeroLevels(editableLevels.value)
    toast.success('能力值更新成功！')
    isLevelsModalOpen.value = false
    // 重新抓取資料以更新雷達表
    await fetchHeroes()
    await fetchHeroesLevels() // 🌟 補上這行！讓等級對照表重新抓取最新資料
  } catch (error) {
    toast.error('更新失敗，請檢查 Console')
  }
}

onMounted(() => {
  fetchHeroes()
  fetchHeroesLevels()
})
</script>

<template>
  <div class="max-w-5xl mx-auto p-4 sm:p-6 mt-4">
    <div
      class="bg-slate-900/60 backdrop-blur-xl shadow-2xl shadow-black/50 rounded-2xl border border-slate-800/60 overflow-hidden"
    >
      <div
        class="sticky top-0 z-40 p-4 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 shadow-[0_4px_20px_rgba(0,0,0,0.3)]"
      >
        <!-- 標題與操作按鈕 -->
        <div
          class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-3"
        >
          <h3
            class="text-sm font-bold text-cyan-500/80 uppercase tracking-widest flex items-center gap-2"
          >
            <span class="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></span> Hero 基礎能力值
          </h3>
          <div class="flex gap-2 w-full sm:w-auto">
            <button
              @click="isLevelsModalOpen = true"
              class="flex-1 sm:flex-none justify-center flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-cyan-300 border border-slate-700 hover:border-cyan-500/50 bg-slate-800/50 hover:bg-cyan-900/30 px-3 py-1.5 rounded-lg transition-all shadow-sm hover:shadow-[0_0_8px_rgba(34,211,238,0.3)]"
            >
              <span>⚙️</span> 管理數值
            </button>
            <button
              @click="isCreateModalOpen = true"
              class="flex-1 sm:flex-none justify-center flex items-center gap-2 text-xs font-mono text-cyan-300 hover:text-cyan-200 border border-cyan-500/50 hover:border-cyan-400 bg-cyan-900/30 hover:bg-cyan-800/50 px-3 py-1.5 rounded-lg transition-all shadow-sm hover:shadow-[0_0_8px_rgba(34,211,238,0.4)]"
            >
              <span>＋</span> 新增英雄
            </button>
          </div>
        </div>

        <div class="flex overflow-x-auto gap-3 pb-2 snap-x custom-scrollbar">
          <div
            v-for="stat in levelStats"
            :key="stat.level"
            class="flex-none bg-slate-800/80 border border-slate-700 rounded-lg p-3 min-w-[190px] shadow-lg snap-start hover:border-cyan-700/50 transition-colors"
          >
            <div class="text-sm font-black text-cyan-400 mb-2 border-b border-slate-700 pb-1">
              Lv. {{ stat.level }}
            </div>
            <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-mono">
              <div class="flex justify-between">
                <span class="text-red-400/80">HP</span>
                <span class="font-bold text-slate-200">{{ stat.hp }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-green-400/80">EXP</span>
                <span class="font-bold text-slate-200">{{ stat.exp }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-orange-400/80">ATK</span>
                <span class="font-bold text-slate-200">{{ stat.atk }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-blue-400/80">DEF</span>
                <span class="font-bold text-slate-200">{{ stat.def }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 狀態顯示區塊 -->
      <div
        v-if="isLoading"
        class="p-16 text-center flex flex-col items-center justify-center space-y-4"
      >
        <div
          class="w-10 h-10 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]"
        ></div>
        <span class="text-cyan-500/80 font-mono tracking-widest animate-pulse text-sm"
          >SYSTEM CONNECTING...</span
        >
      </div>
      <div
        v-else-if="errorMessage"
        class="p-8 text-center text-red-400 bg-red-950/20 border-y border-red-900/50 font-medium flex items-center justify-center gap-2"
      >
        <span>⚠️</span> {{ errorMessage }}
      </div>
      <div
        v-else-if="heroes.length === 0"
        class="p-20 text-center flex flex-col items-center justify-center"
      >
        <span class="text-6xl mb-4 grayscale opacity-20 drop-shadow-md">🦸‍♂️</span>
        <p class="text-xl font-bold text-slate-400 tracking-wider">NO DATA FOUND</p>
        <p class="text-sm text-slate-500 mt-2 font-mono">系統資料庫目前沒有任何紀錄</p>
      </div>

      <!-- 列表區塊 -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 p-6 bg-slate-950/50">
        <div
          v-for="hero in heroes"
          :key="hero.id"
          class="bg-slate-800/80 rounded-2xl p-6 shadow-lg border border-slate-700 hover:shadow-[0_0_25px_rgba(34,211,238,0.15)] hover:border-cyan-500/50 hover:-translate-y-1 transition-all duration-300 group flex flex-col items-center text-center relative overflow-hidden"
        >
          <!-- 裝飾用背景色塊 -->
          <div
            class="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          ></div>
          <div
            class="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-cyan-900/20 to-transparent"
          ></div>

          <!-- 字母頭像 -->
          <div
            class="relative w-20 h-20 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-cyan-400 font-black text-3xl shadow-inner mb-4 border border-slate-700 ring-2 ring-cyan-500/20 group-hover:ring-cyan-400/60 transition-all duration-300 overflow-hidden"
          >
            <img v-if="hero.image_url" :src="hero.image_url" class="w-full h-full object-cover" />
            <span v-else>{{ hero.name ? hero.name.charAt(0).toUpperCase() : '?' }}</span>
          </div>

          <span
            class="text-xl font-bold text-slate-100 tracking-wider group-hover:text-cyan-300 transition-colors"
            >{{ hero.name }}</span
          >

          <!-- 後台管理操作區塊 -->
          <div class="mt-6 w-full flex gap-3 pt-5 border-t border-slate-700/80 relative z-10">
            <button
              @click="promptEditHero(hero)"
              class="flex-1 w-full bg-slate-800/50 text-slate-400 hover:bg-cyan-950/30 hover:text-cyan-300 font-medium py-2.5 rounded-lg transition-all duration-300 border border-slate-700 hover:border-cyan-700/60 hover:shadow-[0_0_10px_rgba(34,211,238,0.15)] text-sm tracking-widest"
            >
              編輯
            </button>
            <button
              @click="promptDeleteHero(hero)"
              class="flex-1 bg-slate-800/50 text-slate-400 hover:bg-red-950/30 hover:text-red-400 font-medium py-2.5 rounded-lg transition-all duration-300 border border-slate-700 hover:border-red-800/60 hover:shadow-[0_0_10px_rgba(239,68,68,0.15)] text-sm tracking-widest"
            >
              刪除
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 新增英雄 Modal (泡泡視窗) -->
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="isCreateModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      >
        <div
          class="w-full max-w-md bg-slate-900/80 backdrop-blur-xl border border-cyan-700/50 rounded-2xl shadow-2xl shadow-cyan-500/10 flex flex-col"
        >
          <div class="flex justify-between items-center p-4 border-b border-slate-800 shrink-0">
            <h3
              class="text-lg font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-3"
            >
              <span class="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
              招募新英雄
            </h3>
            <button
              @click="isCreateModalOpen = false"
              class="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-cyan-400 hover:bg-slate-800 rounded-full transition-colors"
            >
              ✕
            </button>
          </div>
          <div class="p-6">
            <label for="heroName" class="block text-sm font-mono text-cyan-500/80 mb-2"
              >英雄名稱 (HERO NAME)</label
            >
            <input
              id="heroName"
              v-model="newHeroName"
              @keyup.enter="handleCreateHero"
              type="text"
              placeholder="請輸入英雄代號..."
              class="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all placeholder:text-slate-600 font-bold tracking-wider"
            />
          </div>
          <div class="p-4 border-t border-slate-800 shrink-0 flex justify-end gap-3">
            <button
              @click="isCreateModalOpen = false"
              class="text-slate-400 hover:text-slate-200 font-bold py-2 px-4 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              @click="handleCreateHero"
              :disabled="isCreating"
              class="bg-cyan-500/80 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 font-bold py-2 px-6 rounded-lg transition-all shadow-md shadow-cyan-500/10 hover:shadow-lg hover:shadow-cyan-500/20"
            >
              {{ isCreating ? '連線中...' : '確認招募' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 編輯英雄 Modal (包含圖片上傳) -->
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="isEditModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      >
        <div
          class="w-full max-w-2xl bg-slate-900/80 backdrop-blur-xl border border-cyan-700/50 rounded-2xl shadow-2xl shadow-cyan-500/10 flex flex-col max-h-[90vh]"
        >
          <div class="flex justify-between items-center p-4 border-b border-slate-800 shrink-0">
            <h3
              class="text-lg font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-3"
            >
              <span class="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
              英雄檔案編輯 (HERO FILE)
            </h3>
            <button
              @click="isEditModalOpen = false"
              class="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-cyan-400 hover:bg-slate-800 rounded-full transition-colors"
            >
              ✕
            </button>
          </div>

          <div class="p-6 overflow-y-auto custom-scrollbar space-y-6">
            <!-- 基本資料 -->
            <div>
              <label class="block text-xs font-mono text-cyan-500/80 mb-2"
                >英雄代號 (HERO NAME)</label
              >
              <input
                v-model="editingHero.name"
                @keyup.enter="handleEditHero"
                type="text"
                class="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all font-bold tracking-wider"
              />
            </div>

            <!-- 影像記錄資料庫 (Gallery) -->
            <div class="pt-6 border-t border-slate-800">
              <div class="flex justify-between items-center mb-4">
                <h4
                  class="text-sm font-bold text-cyan-500/80 uppercase tracking-widest flex items-center gap-2"
                >
                  <span class="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-pulse"></span>
                  影像記錄資料庫 (ARCHIVED RECORDS)
                </h4>
                <button
                  @click="galleryInput?.click()"
                  class="text-xs font-mono font-bold bg-cyan-900/30 hover:bg-cyan-800/50 text-cyan-300 border border-cyan-500/50 px-3 py-1.5 rounded-lg transition-colors shadow-sm hover:shadow-[0_0_8px_rgba(34,211,238,0.4)]"
                >
                  ＋ 擴充影像
                </button>
                <input
                  type="file"
                  ref="galleryInput"
                  @change="handleGallerySelect"
                  accept="image/*"
                  multiple
                  class="hidden"
                />
              </div>

              <!-- 圖片列表 Grid -->
              <div
                v-if="galleryImages.length > 0 || newGalleryFiles.length > 0"
                class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4"
              >
                <!-- 🌟 將待上傳的新圖片移到最上方 -->
                <div
                  v-for="(newImg, index) in newGalleryFiles"
                  :key="'new-' + index"
                  class="relative group aspect-square rounded-lg border-2 border-cyan-500/50 border-dashed overflow-hidden bg-cyan-950/20"
                >
                  <img :src="newImg.preview" class="w-full h-full object-cover opacity-50" />
                  <div
                    class="absolute top-2 right-2 bg-cyan-500/90 text-slate-900 text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider"
                  >
                    待上傳
                  </div>
                  <div
                    class="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300 backdrop-blur-sm"
                  >
                    <button
                      @click="removeNewGalleryImage(index)"
                      class="text-orange-400 border border-orange-500/50 bg-orange-900/50 px-3 py-1.5 rounded font-mono text-xs hover:bg-orange-500 hover:text-white transition-colors shadow-lg"
                    >
                      取消上傳
                    </button>
                  </div>
                </div>

                <!-- 顯示從資料庫讀取的現有圖片 -->
                <div
                  v-for="image in galleryImages"
                  :key="image.id"
                  class="relative group aspect-square rounded-lg border border-slate-700 overflow-hidden bg-slate-900 shadow-inner"
                >
                  <img
                    :src="image.url || image.image_url"
                    class="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-300"
                  />
                  <div
                    class="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300 backdrop-blur-sm"
                  >
                    <button
                      @click="promptDeleteGalleryImage(image.id)"
                      class="text-red-400 border border-red-500/50 bg-red-900/50 px-3 py-1.5 rounded font-mono text-xs hover:bg-red-500 hover:text-white transition-colors shadow-lg"
                    >
                      永久刪除
                    </button>
                  </div>
                </div>
              </div>

              <!-- 空狀態 -->
              <div
                v-else
                class="text-center py-8 text-slate-500 text-xs font-mono border-2 border-dashed border-slate-800 rounded-xl bg-slate-900/30"
              >
                [ SYSTEM EMPTY ] 尚未建立任何相關影像記錄
              </div>
            </div>
          </div>

          <div class="p-4 border-t border-slate-800 shrink-0 flex justify-end gap-3">
            <button
              @click="isEditModalOpen = false"
              class="text-slate-400 hover:text-slate-200 font-bold py-2 px-4 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              @click="handleEditHero"
              :disabled="isSavingEdit"
              class="bg-cyan-500/80 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 font-bold py-2 px-6 rounded-lg transition-all shadow-md shadow-cyan-500/10 hover:shadow-lg hover:shadow-cyan-500/20"
            >
              {{ isSavingEdit ? '連線中...' : '確認更新' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 等級管理 Modal (泡泡視窗) -->
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="isLevelsModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      >
        <!-- Modal Panel -->
        <div
          class="w-full max-w-2xl bg-slate-900/80 backdrop-blur-xl border border-cyan-700/50 rounded-2xl shadow-2xl shadow-cyan-500/10 flex flex-col max-h-[85vh]"
        >
          <!-- Header -->
          <div class="flex justify-between items-center p-4 border-b border-slate-800 shrink-0">
            <h3
              class="text-lg font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-3"
            >
              <span class="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
              編輯 Hero 基礎能力值
            </h3>
            <button
              @click="isLevelsModalOpen = false"
              class="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-cyan-400 hover:bg-slate-800 rounded-full transition-colors"
            >
              ✕
            </button>
          </div>

          <!-- Content (可捲動的表單) -->
          <div class="p-6 overflow-y-auto custom-scrollbar space-y-4">
            <div
              v-for="(level, index) in editableLevels"
              :key="level.level"
              class="grid grid-cols-5 gap-3 items-center bg-slate-800/50 p-3 rounded-lg border border-slate-700"
            >
              <div
                class="col-span-1 text-center font-black text-cyan-400 bg-slate-900/50 py-2 rounded-md border border-slate-700"
              >
                Lv. {{ level.level }}
              </div>
              <div class="col-span-4 grid grid-cols-4 gap-3 text-xs font-mono">
                <div class="flex flex-col">
                  <label :for="`hp-${index}`" class="text-red-400/80 mb-1">HP</label>
                  <input
                    :id="`hp-${index}`"
                    v-model.number="level.hp"
                    type="number"
                    class="w-full bg-slate-900/80 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                  />
                </div>
                <div class="flex flex-col">
                  <label :for="`exp-${index}`" class="text-green-400/80 mb-1">EXP</label>
                  <input
                    :id="`exp-${index}`"
                    v-model.number="level.exp"
                    type="number"
                    class="w-full bg-slate-900/80 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                  />
                </div>
                <div class="flex flex-col">
                  <label :for="`atk-${index}`" class="text-orange-400/80 mb-1">ATK</label>
                  <input
                    :id="`atk-${index}`"
                    v-model.number="level.atk"
                    type="number"
                    class="w-full bg-slate-900/80 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                  />
                </div>
                <div class="flex flex-col">
                  <label :for="`def-${index}`" class="text-blue-400/80 mb-1">DEF</label>
                  <input
                    :id="`def-${index}`"
                    v-model.number="level.def"
                    type="number"
                    class="w-full bg-slate-900/80 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="p-4 border-t border-slate-800 shrink-0 flex justify-end">
            <button
              @click="handleSaveChanges"
              class="bg-cyan-500/80 hover:bg-cyan-500 text-slate-900 font-bold py-2 px-6 rounded-lg transition-all shadow-md shadow-cyan-500/10 hover:shadow-lg hover:shadow-cyan-500/20"
            >
              儲存變更
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 刪除確認 Modal (危險操作) -->
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="isDeleteModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      >
        <div
          class="w-full max-w-sm bg-slate-900/90 backdrop-blur-xl border border-red-700/50 rounded-2xl shadow-2xl shadow-red-500/20 flex flex-col"
        >
          <div class="flex justify-between items-center p-4 border-b border-slate-800 shrink-0">
            <h3
              class="text-lg font-bold text-red-400 uppercase tracking-widest flex items-center gap-3"
            >
              <span class="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
              警告：刪除確認
            </h3>
            <button
              @click="isDeleteModalOpen = false"
              class="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-full transition-colors"
            >
              ✕
            </button>
          </div>

          <div class="p-6 text-slate-300 text-center">
            <p>
              確定要將
              <span class="text-cyan-300 font-bold text-lg">[{{ heroToDelete?.name }}]</span>
            </p>
            <p>從神盾局資料庫中永久刪除嗎？</p>
            <p
              class="text-xs text-red-400/80 mt-4 font-mono bg-red-950/30 p-2 rounded border border-red-900/50"
            >
              ※ 警告：此操作將無法復原 (IRREVERSIBLE)
            </p>
          </div>

          <div class="p-4 border-t border-slate-800 shrink-0 flex justify-end gap-3">
            <button
              @click="isDeleteModalOpen = false"
              class="text-slate-400 hover:text-slate-200 font-bold py-2 px-4 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              @click="confirmDeleteHero"
              :disabled="isDeleting"
              class="bg-red-600/80 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-lg transition-all shadow-md shadow-red-500/20 hover:shadow-lg hover:shadow-red-500/40"
            >
              {{ isDeleting ? '刪除中...' : '確認刪除' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 刪除影像確認 Modal (疊加在編輯視窗之上) -->
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="isDeleteImageModalOpen"
        class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      >
        <div
          class="w-full max-w-sm bg-slate-900/95 backdrop-blur-xl border border-red-700/50 rounded-2xl shadow-2xl shadow-red-500/30 flex flex-col"
        >
          <div class="flex justify-between items-center p-4 border-b border-slate-800 shrink-0">
            <h3
              class="text-lg font-bold text-red-400 uppercase tracking-widest flex items-center gap-3"
            >
              <span class="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
              警告：影像刪除
            </h3>
            <button
              @click="isDeleteImageModalOpen = false"
              class="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-full transition-colors"
            >
              ✕
            </button>
          </div>

          <div class="p-6 text-slate-300 text-center">
            <p>確定要將這張影像</p>
            <p>從神盾局資料庫中永久刪除嗎？</p>
            <p
              class="text-xs text-red-400/80 mt-4 font-mono bg-red-950/30 p-2 rounded border border-red-900/50"
            >
              ※ 警告：此操作將無法復原 (IRREVERSIBLE)
            </p>
          </div>

          <div class="p-4 border-t border-slate-800 shrink-0 flex justify-end gap-3">
            <button
              @click="isDeleteImageModalOpen = false"
              class="text-slate-400 hover:text-slate-200 font-bold py-2 px-4 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              @click="confirmDeleteGalleryImage"
              :disabled="isDeletingImage"
              class="bg-red-600/80 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-lg transition-all shadow-md shadow-red-500/20 hover:shadow-lg hover:shadow-red-500/40"
            >
              {{ isDeletingImage ? '刪除中...' : '確認刪除' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 美化橫向卷軸，搭配黑暗科幻風 */
.custom-scrollbar::-webkit-scrollbar {
  height: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: #0f172a; /* slate-950 */
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #334155; /* slate-700 */
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #06b6d4; /* cyan-500 */
}
</style>
