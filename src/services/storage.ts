import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
    HAS_SEEN_ONBOARDING: '@rem_has_seen_onboarding',
};

export const StorageService = {
    async hasSeenOnboarding(): Promise<boolean> {
        try {
            const value = await AsyncStorage.getItem(KEYS.HAS_SEEN_ONBOARDING);
            return value === 'true';
        } catch {
            return false;
        }
    },

    async setHasSeenOnboarding(value: boolean): Promise<void> {
        try {
            await AsyncStorage.setItem(KEYS.HAS_SEEN_ONBOARDING, value ? 'true' : 'false');
        } catch (error) {
            console.error('Error saving onboarding flag:', error);
        }
    },

    async clearAll(): Promise<void> {
        try {
            await AsyncStorage.clear();
        } catch (error) {
            console.error('Error clearing storage:', error);
        }
    },
};
