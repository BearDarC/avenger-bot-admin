import {ref} from 'vue';
import axios from '@/utils/axios';

// 將型別定義移到這裡，未來如果有 HeroCreate 或 HeroEdit 也可以共用
export interface Hero {
    id: number;
    name: string;
    image_url?: string; // 擴充圖片網址欄位
}

export interface heroLevel {
    id: number;
    health: number;
    exp: number;
    attack: number;
    defense: number;
}

export function useHeroes() {
    // 共用的狀態
    const heroes = ref<Hero[]>([]);
    const heroLevels = ref<heroLevel[]>([]);

    const isLoading = ref(true);
    const errorMessage = ref('');

    // 取得英雄列表
    const fetchHeroes = async () => {
        try {
            isLoading.value = true;
            const response = await axios.get('/heroes');

            heroes.value = response.data;
        } catch (error) {
            errorMessage.value = '載入Hero列表失敗';
            console.error('API 錯誤:', error);
        } finally {
            isLoading.value = false;
        }
    };

    const fetchHeroesLevels = async () => {
        try {
            isLoading.value = true;
            const response = await axios.get('/heroes/levels');

            heroLevels.value = response.data;
        } catch (error) {
            errorMessage.value = '載入Hero列表失敗';
            console.error('API 錯誤:', error);
        } finally {
            isLoading.value = false;
        }
    };

    // 取得單筆英雄
    const getHero = async (id: number) => {
        const response = await axios.get(`/heroes/${id}`);
        return response.data;
    };

    // 新增英雄
    const createHero = async (heroData: { name: string }) => {
        await axios.post('/heroes', heroData);
    }

    // 更新英雄
    const updateHero = async (id: number, updatedData: { name: string }) => {
        try {
            // 這裡會打到 HeroApiController 的 update 方法
            await axios.put(`/heroes/${id}`, updatedData);

            // 成功後直接更新前端陣列的資料，畫面就會自動變更
            const index = heroes.value.findIndex(hero => hero.id === id);
            if (index !== -1) {
                // 直接使用傳入的參數 id，解決 TypeScript 認為 array[index] 可能為 undefined 的警告
                heroes.value[index] = {...heroes.value[index], ...updatedData, id: id};
            }
        } catch (error) {
            console.error('更新失敗:', error);
            alert('更新失敗，請檢查 Console 錯誤訊息');
        }
    };

    // 刪除英雄
    const deleteHero = async (id: number) => {
        // 移除 window.confirm，由 UI 層的泡泡視窗負責確認
        // 若發生錯誤會直接往上拋出，交由畫面顯示 toast
        await axios.delete(`/heroes/${id}`);
        heroes.value = heroes.value.filter(hero => hero.id !== id);
    };

    const updateHeroLevels = async (levels: any[]) => {
        const payload = levels.map(level => ({
            level: level.level, // 配合後端驗證規則，這裡必須是 level
            hp: level.hp,
            exp: level.exp,
            atk: level.atk,
            def: level.def
        }));

        // 將陣列包裝成 JSON 物件 { "levels": [...] } 送出
        await axios.post('/heroes/levels', {levels: payload});
    };

    // 上傳英雄照片
    const uploadHeroImage = async (id: number, file: File) => {
        const formData = new FormData();
        formData.append('image', file);
        // 記得 axios 傳送檔案時要設定 Content-Type
        await axios.post(`/heroes/uploadImage/${id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    };

    // 刪除英雄照片
    const deleteHeroImage = async (id: number) => {
        await axios.delete(`/heroes/deleteImage/${id}`);
    };

    // 把元件會用到的變數和方法 return 出去
    return {
        heroes,
        heroLevels,
        isLoading,
        errorMessage,
        fetchHeroes,
        fetchHeroesLevels,
        getHero,
        createHero,
        updateHero,
        uploadHeroImage,
        updateHeroLevels,
        deleteHero,
        deleteHeroImage,
    };
}