import {ref} from 'vue';
import axios from '@/utils/axios';

export interface TypoGroup {
    id: number;
    channel_id: string;
    is_active: number;
    name: string;
    created_at?: string;
    updated_at?: string;
}

export interface TypoStatsSummary {
    total_typos: number;
    distinct_users: number;
    distinct_typos: number;
}

export interface TypoRankItem {
    typo_id: number;
    wrong: string;
    correct: string;
    total: number;
}

export interface UserRankItem {
    user_id: number;
    name: string;
    total: number;
}

export interface TrendItem {
    date: string;
    total: number;
}

export interface TypoStatsData {
    summary: TypoStatsSummary;
    typo_ranking: TypoRankItem[];
    user_ranking: UserRankItem[];
    trend: TrendItem[];
}

export function useTypos() {
    const groups = ref<TypoGroup[]>([]);
    const stats = ref<TypoStatsData | null>(null);
    const isLoadingGroups = ref(false);
    const isLoadingStats = ref(false);
    const errorMsg = ref('');

    const fetchGroups = async () => {
        try {
            isLoadingGroups.value = true;
            errorMsg.value = '';
            const response = await axios.get('/typos/groups');
            groups.value = response.data;
        } catch (error: any) {
            errorMsg.value = '載入群組列表失敗';
            console.error('API 錯誤:', error);
        } finally {
            isLoadingGroups.value = false;
        }
    };

    const fetchStats = async (channelId: string, startDate?: string, endDate?: string) => {
        try {
            isLoadingStats.value = true;
            errorMsg.value = '';
            const params: any = { channel_id: channelId };
            if (startDate) params.start_date = startDate;
            if (endDate) params.end_date = endDate;

            const response = await axios.get('/typos/stats', { params });
            stats.value = response.data;
        } catch (error: any) {
            errorMsg.value = '載入錯字統計失敗';
            console.error('API 錯誤:', error);
        } finally {
            isLoadingStats.value = false;
        }
    };

    const fetchUserStats = async (channelId: string, userId: number, startDate?: string, endDate?: string) => {
        try {
            const params: any = { channel_id: channelId, user_id: userId };
            if (startDate) params.start_date = startDate;
            if (endDate) params.end_date = endDate;

            const response = await axios.get('/typos/user-stats', { params });
            return response.data;
        } catch (error: any) {
            console.error('API 錯誤:', error);
            throw error;
        }
    };

    const fetchTypoUsers = async (channelId: string, typoId: number, startDate?: string, endDate?: string) => {
        try {
            const params: any = { channel_id: channelId, typo_id: typoId };
            if (startDate) params.start_date = startDate;
            if (endDate) params.end_date = endDate;

            const response = await axios.get('/typos/typo-users', { params });
            return response.data;
        } catch (error: any) {
            console.error('API 錯誤:', error);
            throw error;
        }
    };

    return {
        groups,
        stats,
        isLoadingGroups,
        isLoadingStats,
        errorMsg,
        fetchGroups,
        fetchStats,
        fetchUserStats,
        fetchTypoUsers,
    };
}
