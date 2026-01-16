import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Reminder } from '../types';

// Configure how notifications behave when the app is in foreground
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

// Android Notification Channel IDs
const ANDROID_CHANNEL_ID = 'reminders';
const ANDROID_URGENT_CHANNEL_ID = 'urgent-reminders';
const ANDROID_COUNTDOWN_CHANNEL_ID = 'countdown';

export const NotificationCategories = {
    REMINDER: 'REMINDER_CATEGORY',
    COUNTDOWN: 'COUNTDOWN_CATEGORY',
};

export const NotificationActions = {
    SNOOZE_AUTO: 'SNOOZE_AUTO',
    SNOOZE_CUSTOM: 'SNOOZE_CUSTOM', // Opens app for custom snooze
    COMPLETE: 'COMPLETE',
};

// Notification ID suffixes
const COUNTDOWN_SUFFIX = '_countdown';
const URGENT_ALARM_SUFFIX = '_urgent';

// Calculate snooze duration based on snooze count
export const getProgressiveSnoozeDuration = (snoozeCount: number = 0): number => {
    const durations = [1, 5, 10, 15]; // minutes
    const index = Math.min(snoozeCount, durations.length - 1);
    return durations[index];
};

// Get display text for the snooze button
export const getSnoozeButtonText = (snoozeCount: number = 0): string => {
    const duration = getProgressiveSnoozeDuration(snoozeCount);
    return `Snooze ${duration}m`;
};

// Format countdown time remaining
const formatTimeRemaining = (ms: number): string => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    if (minutes > 0) {
        return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
};

export const NotificationService = {
    // Initialize notification channels for Android
    initialize: async () => {
        if (Platform.OS === 'android') {
            // Regular reminders channel
            await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
                name: 'Reminders',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF231F7C',
                sound: 'default',
                enableVibrate: true,
                enableLights: true,
            });

            // Urgent reminders channel (full screen intent)
            await Notifications.setNotificationChannelAsync(ANDROID_URGENT_CHANNEL_ID, {
                name: 'Urgent Reminders',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 500, 200, 500, 200, 500],
                lightColor: '#FF0000',
                sound: 'default',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
            });

            // Countdown channel (low priority, silent)
            await Notifications.setNotificationChannelAsync(ANDROID_COUNTDOWN_CHANNEL_ID, {
                name: 'Snooze Countdown',
                importance: Notifications.AndroidImportance.LOW,
                enableVibrate: false,
                sound: undefined,
            });

            console.log('[Notification] Android channels created');
        }
    },

    requestPermissions: async () => {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }
        console.log('[Notification] Permission status:', finalStatus);
        return finalStatus === 'granted';
    },

    setupCategories: async () => {
        // Main reminder category
        await Notifications.setNotificationCategoryAsync(
            NotificationCategories.REMINDER,
            [
                {
                    identifier: NotificationActions.SNOOZE_AUTO,
                    buttonTitle: 'Snooze',
                    options: { opensAppToForeground: false },
                },
                {
                    identifier: NotificationActions.SNOOZE_CUSTOM,
                    buttonTitle: 'Edit',
                    options: { opensAppToForeground: true },
                },
                {
                    identifier: NotificationActions.COMPLETE,
                    buttonTitle: 'Complete',
                    options: { opensAppToForeground: false },
                },
            ]
        );

        // Countdown category (tap to open app)
        await Notifications.setNotificationCategoryAsync(
            NotificationCategories.COUNTDOWN,
            []
        );
    },

    // Dismiss a displayed notification
    dismissNotification: async (reminderId: string) => {
        try {
            await Notifications.dismissNotificationAsync(reminderId);
            console.log(`[Notification] Dismissed: ${reminderId}`);
        } catch (error) {
            console.log(`[Notification] Failed to dismiss: ${reminderId}`, error);
        }
    },

    // Dismiss all notifications for a reminder (including countdown)
    dismissAllForReminder: async (reminderId: string) => {
        await NotificationService.dismissNotification(reminderId);
        await NotificationService.dismissNotification(reminderId + COUNTDOWN_SUFFIX);
        await NotificationService.cancelReminder(reminderId + URGENT_ALARM_SUFFIX);
    },

    scheduleReminder: async (reminder: Reminder) => {
        const trigger = reminder.dueDate.toDate();
        const now = new Date();

        // Log timezone info
        const tzOffset = -now.getTimezoneOffset();
        const tzHours = Math.floor(Math.abs(tzOffset) / 60);
        const tzMinutes = Math.abs(tzOffset) % 60;
        const tzSign = tzOffset >= 0 ? '+' : '-';
        const tzString = `UTC${tzSign}${tzHours.toString().padStart(2, '0')}:${tzMinutes.toString().padStart(2, '0')}`;

        console.log(`[Notification] Timezone: ${tzString}`);
        console.log(`[Notification] Checking reminder: "${reminder.title}"`);
        console.log(`[Notification]   Due (UTC): ${trigger.toISOString()}`);
        console.log(`[Notification]   Due (Local): ${trigger.toLocaleString()}`);
        console.log(`[Notification]   Now (Local): ${now.toLocaleString()}`);

        if (trigger <= now && !reminder.snoozedUntil) {
            console.log(`[Notification] ❌ Skipping - reminder is in the past`);
            return;
        }

        const activeDate = reminder.snoozedUntil ? reminder.snoozedUntil.toDate() : trigger;

        if (activeDate <= now) {
            console.log(`[Notification] ❌ Skipping - active date is in the past`);
            return;
        }

        const msUntilTrigger = activeDate.getTime() - now.getTime();
        const secondsUntil = Math.round(msUntilTrigger / 1000);
        console.log(`[Notification] ✅ Scheduling for ${activeDate.toLocaleString()} (in ${secondsUntil}s)`);

        // Determine channel based on urgency
        const isUrgent = reminder.urgency === 'urgent';
        const channelId = Platform.OS === 'android'
            ? (isUrgent ? ANDROID_URGENT_CHANNEL_ID : ANDROID_CHANNEL_ID)
            : undefined;

        try {
            await Notifications.scheduleNotificationAsync({
                content: {
                    title: isUrgent ? `🚨 URGENT: ${reminder.title}` : reminder.title,
                    body: isUrgent
                        ? (reminder.notes || 'This task requires your immediate attention!')
                        : (reminder.notes || 'Time to complete this task!'),
                    categoryIdentifier: NotificationCategories.REMINDER,
                    data: {
                        reminderId: reminder.id,
                        userId: reminder.userId,
                        urgency: reminder.urgency || 'normal',
                    },
                    sound: true,
                    priority: isUrgent ? Notifications.AndroidNotificationPriority.MAX : undefined,
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: activeDate,
                    channelId,
                },
                identifier: reminder.id,
            });
            console.log(`[Notification] Successfully scheduled: ${reminder.title}`);

            // For urgent reminders, also schedule the follow-up alarm
            if (isUrgent) {
                await NotificationService.scheduleUrgentFollowUp(reminder, activeDate);
            }
        } catch (error) {
            console.error(`[Notification] Failed to schedule: ${reminder.title}`, error);
        }
    },

    // Schedule urgent follow-up alarm (60 seconds after initial notification)
    scheduleUrgentFollowUp: async (reminder: Reminder, initialTime: Date) => {
        const alarmTime = new Date(initialTime.getTime() + 60 * 1000); // 1 minute later
        const now = new Date();

        if (alarmTime <= now) return;

        try {
            await Notifications.scheduleNotificationAsync({
                content: {
                    title: '🚨 URGENT: ' + reminder.title,
                    body: 'This reminder requires your immediate attention!',
                    categoryIdentifier: NotificationCategories.REMINDER,
                    data: {
                        reminderId: reminder.id,
                        userId: reminder.userId,
                        isUrgentAlarm: true,
                    },
                    sound: true,
                    priority: Notifications.AndroidNotificationPriority.MAX,
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: alarmTime,
                    channelId: Platform.OS === 'android' ? ANDROID_URGENT_CHANNEL_ID : undefined,
                },
                identifier: reminder.id + URGENT_ALARM_SUFFIX,
            });
            console.log(`[Notification] Urgent follow-up scheduled for ${alarmTime.toLocaleString()}`);
        } catch (error) {
            console.error(`[Notification] Failed to schedule urgent follow-up`, error);
        }
    },

    // Schedule countdown notification (shows time remaining)
    scheduleCountdownNotification: async (reminderId: string, reminderTitle: string, snoozedUntil: Date) => {
        const now = new Date();
        const msRemaining = snoozedUntil.getTime() - now.getTime();

        if (msRemaining <= 0) return;

        // Format target time nicely
        const timeString = snoozedUntil.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const minutesRemaining = Math.ceil(msRemaining / 60000);

        try {
            await Notifications.scheduleNotificationAsync({
                content: {
                    title: `⏰ Snoozed: ${reminderTitle}`,
                    body: `Will remind you at ${timeString} (in ${minutesRemaining} min)`,
                    categoryIdentifier: NotificationCategories.COUNTDOWN,
                    data: { reminderId, isCountdown: true },
                    sticky: true, // Keep notification visible on Android
                },
                trigger: null, // Show immediately
                identifier: reminderId + COUNTDOWN_SUFFIX,
            });
            console.log(`[Notification] Countdown notification shown for ${reminderId}`);
        } catch (error) {
            console.error(`[Notification] Failed to show countdown`, error);
        }
    },

    // Cancel countdown notification
    cancelCountdownNotification: async (reminderId: string) => {
        try {
            await Notifications.cancelScheduledNotificationAsync(reminderId + COUNTDOWN_SUFFIX);
            await Notifications.dismissNotificationAsync(reminderId + COUNTDOWN_SUFFIX);
        } catch (error) {
            // Ignore errors - notification might not exist
        }
    },

    cancelReminder: async (reminderId: string) => {
        await Notifications.cancelScheduledNotificationAsync(reminderId);
        await NotificationService.cancelCountdownNotification(reminderId);
        // Also cancel urgent follow-up if exists
        try {
            await Notifications.cancelScheduledNotificationAsync(reminderId + URGENT_ALARM_SUFFIX);
        } catch (error) {
            // Ignore
        }
    },

    // Re-schedule everything (expensive, but useful for sync)
    syncNotifications: async (reminders: Reminder[]) => {
        await Notifications.cancelAllScheduledNotificationsAsync();
        for (const r of reminders) {
            if (!r.isCompleted) {
                await NotificationService.scheduleReminder(r);
            }
        }
    }
};
