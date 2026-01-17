import { NativeModules, Platform, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';

const { UrgentAlarmModule } = NativeModules;

export interface PermissionStatus {
    notifications: boolean;
    exactAlarms: boolean;      // Android 12+ only
    batteryOptimization: boolean;  // Android only
    overlay: boolean;          // Android only - Display over other apps
}

/**
 * PermissionService - Centralized permission management
 * 
 * Handles checking and requesting all permissions needed for reliable
 * reminder delivery across platforms.
 */
export const PermissionService = {
    /**
     * Check all required permissions
     */
    checkAllPermissions: async (): Promise<PermissionStatus> => {
        const [notifications, exactAlarms, batteryOptimization, overlay] = await Promise.all([
            PermissionService.checkNotificationPermission(),
            PermissionService.checkExactAlarmPermission(),
            PermissionService.checkBatteryOptimization(),
            PermissionService.checkOverlayPermission(),
        ]);

        return {
            notifications,
            exactAlarms,
            batteryOptimization,
            overlay,
        };
    },

    /**
     * Check if all critical permissions are granted
     */
    hasAllCriticalPermissions: async (): Promise<boolean> => {
        const status = await PermissionService.checkAllPermissions();

        // On iOS, only notifications matter
        if (Platform.OS === 'ios') {
            return status.notifications;
        }

        // On Android, we need notifications, exact alarms, and overlay
        // Battery optimization is recommended but not blocking
        return status.notifications && status.exactAlarms && status.overlay;
    },

    // ==================== Notification Permission ====================

    /**
     * Check notification permission status
     */
    checkNotificationPermission: async (): Promise<boolean> => {
        const { status } = await Notifications.getPermissionsAsync();
        return status === 'granted';
    },

    /**
     * Request notification permission
     */
    requestNotificationPermission: async (): Promise<boolean> => {
        const { status } = await Notifications.requestPermissionsAsync();
        return status === 'granted';
    },

    // ==================== Exact Alarm Permission (Android 12+) ====================

    /**
     * Check if app can schedule exact alarms
     * Always returns true on iOS and pre-Android 12
     */
    checkExactAlarmPermission: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return true;
        }

        try {
            return await UrgentAlarmModule.canScheduleExactAlarms();
        } catch (error) {
            console.error('[PermissionService] Error checking exact alarm permission:', error);
            return true; // Assume granted on error to not block user
        }
    },

    /**
     * Open system settings for exact alarm permission
     * Only works on Android 12+
     */
    openExactAlarmSettings: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return false;
        }

        try {
            return await UrgentAlarmModule.openExactAlarmSettings();
        } catch (error) {
            console.error('[PermissionService] Error opening exact alarm settings:', error);
            return false;
        }
    },

    // ==================== Battery Optimization (Android) ====================

    /**
     * Check if battery optimization is disabled for this app
     * Always returns true on iOS
     */
    checkBatteryOptimization: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return true;
        }

        try {
            return await UrgentAlarmModule.isIgnoringBatteryOptimizations();
        } catch (error) {
            console.error('[PermissionService] Error checking battery optimization:', error);
            return true; // Assume granted on error
        }
    },

    /**
     * Open battery optimization settings
     * Only works on Android
     */
    openBatteryOptimizationSettings: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return false;
        }

        try {
            return await UrgentAlarmModule.openBatteryOptimizationSettings();
        } catch (error) {
            console.error('[PermissionService] Error opening battery settings:', error);
            return false;
        }
    },

    // ==================== Overlay Permission (Android) ====================

    /**
     * Check if app can draw overlays (display over other apps)
     * Required for showing alarm on lock screen
     * Always returns true on iOS
     */
    checkOverlayPermission: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return true;
        }

        try {
            return await UrgentAlarmModule.canDrawOverlays();
        } catch (error) {
            console.error('[PermissionService] Error checking overlay permission:', error);
            return true; // Assume granted on error
        }
    },

    /**
     * Open overlay permission settings
     * Only works on Android
     */
    openOverlaySettings: async (): Promise<boolean> => {
        if (Platform.OS !== 'android') {
            return false;
        }

        try {
            return await UrgentAlarmModule.openOverlaySettings();
        } catch (error) {
            console.error('[PermissionService] Error opening overlay settings:', error);
            return false;
        }
    },

    // ==================== Utility ====================

    /**
     * Open app settings (for both platforms)
     */
    openAppSettings: async (): Promise<void> => {
        await Linking.openSettings();
    },

    /**
     * Get human-readable permission status
     */
    getPermissionSummary: (status: PermissionStatus): string => {
        const issues: string[] = [];

        if (!status.notifications) {
            issues.push('Notifications disabled');
        }
        if (!status.exactAlarms && Platform.OS === 'android') {
            issues.push('Exact alarms not allowed');
        }
        if (!status.overlay && Platform.OS === 'android') {
            issues.push('Display over other apps not allowed');
        }
        if (!status.batteryOptimization && Platform.OS === 'android') {
            issues.push('Battery optimization enabled (may delay alarms)');
        }

        return issues.length === 0 ? 'All permissions granted' : issues.join(', ');
    },
};
