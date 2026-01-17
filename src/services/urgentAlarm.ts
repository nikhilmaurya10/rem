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

    /**
     * Finish the alarm activity (close the full-screen alarm)
     */
    finishAlarmActivity: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return false;
        }

        try {
            await UrgentAlarmModule.finishAlarmActivity();
            console.log('[UrgentAlarm] Alarm activity finished');
            return true;
        } catch (error) {
            console.error('[UrgentAlarm] Failed to finish alarm activity:', error);
            return false;
        }
    },

    // ==================== Escalation Scheduling ====================

    /**
     * Schedule an escalation alarm at the given timestamp
     * The alarm will fire even if the app is killed
     */
    scheduleEscalation: async (timestamp: number, reminderId: string, reminderTitle: string): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            console.log('[UrgentAlarm] Escalation scheduling not available on iOS');
            return false;
        }

        try {
            await UrgentAlarmModule.scheduleEscalation(timestamp, reminderId, reminderTitle);
            console.log(`[UrgentAlarm] Escalation scheduled for ${new Date(timestamp).toLocaleString()}`);
            return true;
        } catch (error) {
            console.error('[UrgentAlarm] Failed to schedule escalation:', error);
            return false;
        }
    },

    /**
     * Cancel a scheduled escalation alarm
     * CRITICAL: Call this when user interacts with notification to prevent ghost alarms
     */
    cancelEscalation: async (reminderId: string): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return true; // No-op on iOS
        }

        try {
            await UrgentAlarmModule.cancelEscalation(reminderId);
            console.log(`[UrgentAlarm] Escalation cancelled for ${reminderId}`);
            return true;
        } catch (error) {
            console.error('[UrgentAlarm] Failed to cancel escalation:', error);
            return false;
        }
    },

    // ==================== Done State Management ====================

    /**
     * Mark a reminder as done in native storage (prevents ghost alarms)
     * Call this when user completes or dismisses a reminder
     */
    markReminderDone: async (reminderId: string): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return true; // No-op on iOS
        }

        try {
            await UrgentAlarmModule.markReminderDone(reminderId);
            console.log(`[UrgentAlarm] Marked ${reminderId} as done`);
            return true;
        } catch (error) {
            console.error('[UrgentAlarm] Failed to mark reminder done:', error);
            return false;
        }
    },

    /**
     * Clear the done flag for a reminder
     * Call this when rescheduling a snoozed reminder
     */
    clearReminderDone: async (reminderId: string): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return true; // No-op on iOS
        }

        try {
            await UrgentAlarmModule.clearReminderDone(reminderId);
            console.log(`[UrgentAlarm] Cleared done flag for ${reminderId}`);
            return true;
        } catch (error) {
            console.error('[UrgentAlarm] Failed to clear reminder done:', error);
            return false;
        }
    },

    // ==================== Overlay Permission ====================

    /**
     * Check if app can draw overlays (required for alarm over other apps)
     */
    canDrawOverlays: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return true; // iOS doesn't need this
        }

        try {
            return await UrgentAlarmModule.canDrawOverlays();
        } catch (error) {
            console.error('[UrgentAlarm] Failed to check overlay permission:', error);
            return false;
        }
    },

    /**
     * Open overlay permission settings
     */
    openOverlaySettings: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return false;
        }

        try {
            await UrgentAlarmModule.openOverlaySettings();
            return true;
        } catch (error) {
            console.error('[UrgentAlarm] Failed to open overlay settings:', error);
            return false;
        }
    },

    // ==================== Notification Management ====================

    /**
     * Cancel the alarm notification (stops sound/vibration)
     */
    cancelAlarmNotification: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return true;
        }

        try {
            await UrgentAlarmModule.cancelAlarmNotification();
            console.log('[UrgentAlarm] Alarm notification cancelled');
            return true;
        } catch (error) {
            console.error('[UrgentAlarm] Failed to cancel alarm notification:', error);
            return false;
        }
    },
};
