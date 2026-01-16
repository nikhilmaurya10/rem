import { NativeModules, Platform } from 'react-native';

const { UrgentAlarmModule } = NativeModules;

/**
 * UrgentAlarm - Cross-platform utility for showing alarm over lock screen
 * 
 * Android: Uses native UrgentAlarmActivity with full-screen intent
 * iOS: Falls back to navigation-based alarm (limited without Critical Alerts)
 */
export const UrgentAlarm = {
    /**
     * Show the urgent alarm screen (Android only - uses native activity)
     * On iOS, returns false and you should use navigation instead
     */
    showNativeAlarm: async (reminderId: string, reminderTitle: string): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            console.log('[UrgentAlarm] Native alarm not available on iOS');
            return false;
        }

        try {
            await UrgentAlarmModule.showAlarm(reminderId, reminderTitle);
            console.log('[UrgentAlarm] Native alarm launched');
            return true;
        } catch (error) {
            console.error('[UrgentAlarm] Failed to show native alarm:', error);
            return false;
        }
    },

    /**
     * Send broadcast to trigger alarm (alternative method for Android)
     */
    sendAlarmBroadcast: async (reminderId: string, reminderTitle: string): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return false;
        }

        try {
            await UrgentAlarmModule.sendAlarmBroadcast(reminderId, reminderTitle);
            return true;
        } catch (error) {
            console.error('[UrgentAlarm] Failed to send broadcast:', error);
            return false;
        }
    },

    /**
     * Check if native alarm is available
     */
    isAvailable: (): boolean => {
        return Platform.OS === 'android' && UrgentAlarmModule != null;
    },
};
