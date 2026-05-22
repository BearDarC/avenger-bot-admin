import {ref} from 'vue';
import axios from '@/utils/axios';

// 將型別定義移到這裡，未來如果有 BossCreate 或 BossEdit 也可以共用
export interface Boss {
    id: number;
    name: string;
    image_url?: string; // 擴充圖片網址欄位
}

export interface BossLevel {
    id: number;
    health: number;
    exp: number;
    attack: number;
    defense: number;
}

export function useBosses() {
    // 共用的狀態
    const bosses = ref<Boss[]>([]);
    const bossLevels = ref<BossLevel[]>([]);

    const isLoading = ref(true);
    const errorMessage = ref('');

    // 取得 Boss列表
    const fetchBosses = async () => {
        try {
            isLoading.value = true;
            const response = await axios.get('/bosses');

            bosses.value = response.data;
        } catch (error) {
            errorMessage.value = '載入Boss列表失敗';
            console.error('API 錯誤:', error);
        } finally {
            isLoading.value = false;
        }
    };

    const fetchBossesLevels = async () => {
        try {
            isLoading.value = true;
            const response = await axios.get('/bosses/levels');

            bossLevels.value = response.data;
        } catch (error) {
            errorMessage.value = '載入Boss列表失敗';
            console.error('API 錯誤:', error);
        } finally {
            isLoading.value = false;
        }
    };

    // 取得單筆首領
    const getBoss = async (id: number) => {
        const response = await axios.get(`/bosses/${id}`);
        return response.data;
    };

    // 新增 Boss
    const createBoss = async (bossData: { name: string }) => {
        await axios.post('/bosses', bossData);
    };

    // 更新 Boss
    const updateBoss = async (id: number, updatedData: { name: string }) => {
        try {
            // 這裡會打到 BossApiController 的 update 方法
            await axios.put(`/bosses/${id}`, updatedData);

            // 成功後直接更新前端陣列的資料，畫面就會自動變更
            const index = bosses.value.findIndex(hero => hero.id === id);
            if (index !== -1) {
                // 直接使用傳入的參數 id，解決 TypeScript 認為 array[index] 可能為 undefined 的警告
                bosses.value[index] = {...bosses.value[index], ...updatedData, id: id};
            }
        } catch (error) {
            console.error('更新失敗:', error);
            alert('更新失敗，請檢查 Console 錯誤訊息');
        }
    };

    // 刪除 Boss
    const deleteBoss = async (id: number) => {
        // 移除 window.confirm，由 UI 層的泡泡視窗負責確認
        // 若發生錯誤會直接往上拋出，交由畫面顯示 toast
        await axios.delete(`/bosses/${id}`);
        bosses.value = bosses.value.filter(boss => boss.id !== id);
    };

    const updateBossLevels = async (levels: any[]) => {
        const payload = levels.map(level => ({
            level: level.level, // 配合後端驗證規則，這裡必須是 level
            hp: level.hp,
            exp: level.exp,
            atk: level.atk,
            def: level.def
        }));

        // 將陣列包裝成 JSON 物件 { "levels": [...] } 送出
        await axios.post('/bosses/levels', {levels: payload});
    };

    // 上傳首領照片
    const uploadBossImage = async (id: number, file: File) => {
        const formData = new FormData();
        formData.append('image', file);
        await axios.post(`/bosses/uploadImage/${id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    };

    // 刪除首領照片
    const deleteBossImage = async (id: number) => {
        await axios.delete(`/bosses/deleteImage/${id}`);
    };

    // 把元件會用到的變數和方法 return 出去
    return {
        bosses,
        bossLevels,
        isLoading,
        errorMessage,
        fetchBosses,
        fetchBossesLevels,
        getBoss,
        createBoss,
        deleteBoss,
        updateBoss,
        updateBossLevels,
        uploadBossImage,
        deleteBossImage,
    };
}