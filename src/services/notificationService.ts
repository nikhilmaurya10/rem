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

// Android Notification Channel ID
const ANDROID_CHANNEL_ID = 'reminders';

export const NotificationCategories = {
    REMINDER: 'REMINDER_CATEGORY',
};

export const NotificationActions = {
    SNOOZE_AUTO: 'SNOOZE_AUTO',  // Progressive snooze (1→5→10→15min)
    COMPLETE: 'COMPLETE',
};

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

export const NotificationService = {
    // Initialize notification channel for Android
    initialize: async () => {
        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
                name: 'Reminders',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF231F7C',
                sound: 'default',
                enableVibrate: true,
                enableLights: true,
            });
            console.log('[Notification] Android channel created: ' + ANDROID_CHANNEL_ID);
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
        await Notifications.setNotificationCategoryAsync(
            NotificationCategories.REMINDER,
            [
                {
                    identifier: NotificationActions.SNOOZE_AUTO,
                    buttonTitle: 'Snooze', // Will be dynamically determined on notification
                    options: {
                        opensAppToForeground: false, // Background action!
                    },
                },
                {
                    identifier: NotificationActions.COMPLETE,
                    buttonTitle: 'Complete',
                    options: {
                        opensAppToForeground: false, // Background action!
                    },
                },
            ]
        );
    },

    scheduleReminder: async (reminder: Reminder) => {
        // Only schedule if due date is in the future
        const trigger = reminder.dueDate.toDate();
        const now = new Date();

        // Log both UTC and local time for debugging
        const tzOffset = -now.getTimezoneOffset(); // in minutes
        const tzHours = Math.floor(Math.abs(tzOffset) / 60);
        const tzMinutes = Math.abs(tzOffset) % 60;
        const tzSign = tzOffset >= 0 ? '+' : '-';
        const tzString = `UTC${tzSign}${tzHours.toString().padStart(2, '0')}:${tzMinutes.toString().padStart(2, '0')}`;

        console.log(`[Notification] Timezone: ${tzString}`);
        console.log(`[Notification] Checking reminder: "${reminder.title}"`);
        console.log(`[Notification]   Due (UTC): ${trigger.toISOString()}`);
        console.log(`[Notification]   Due (Local): ${trigger.toLocaleString()}`);
        console.log(`[Notification]   Now (Local): ${now.toLocaleString()}`);

        if (trigger <= now) {
            console.log(`[Notification] ❌ Skipping - reminder is in the past`);
            return; // Don't schedule past events locally
        }

        // If snoozed, use that time instead
        const activeDate = reminder.snoozedUntil ? reminder.snoozedUntil.toDate() : trigger;
        const msUntilTrigger = activeDate.getTime() - now.getTime();
        const secondsUntil = Math.round(msUntilTrigger / 1000);
        console.log(`[Notification] ✅ Scheduling for ${activeDate.toLocaleString()} (in ${secondsUntil}s)`);

        try {
            await Notifications.scheduleNotificationAsync({
                content: {
                    title: reminder.title,
                    body: reminder.notes || 'Time to complete this task!',
                    categoryIdentifier: NotificationCategories.REMINDER,
                    data: { reminderId: reminder.id, userId: reminder.userId },
                    sound: true,
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: activeDate,
                    channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
                },
                identifier: reminder.id, // Use reminder specific ID to easily cancel
            });
            console.log(`[Notification] Successfully scheduled: ${reminder.title}`);
        } catch (error) {
            console.error(`[Notification] Failed to schedule: ${reminder.title}`, error);
        }
    },

    cancelReminder: async (reminderId: string) => {
        await Notifications.cancelScheduledNotificationAsync(reminderId);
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
