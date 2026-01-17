/**
 * NotificationManager - Centralized notification and escalation scheduling
 * 
 * Implements the two-step scheduling logic:
 * 1. Schedule standard notification at reminder time
 * 2. If URGENT: Schedule native escalation 60 seconds later
 * 
 * Also handles cancellation of escalations when user interacts with reminders.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Reminder } from '../types';
import { UrgentAlarm } from './urgentAlarm';

// Notification channel IDs (must match notificationService.ts)
const ANDROID_CHANNEL_ID = 'reminders';
const ANDROID_URGENT_CHANNEL_ID = 'urgent-reminders';

// Notification ID suffixes
const URGENT_ALARM_SUFFIX = '_urgent';

// Escalation delay in milliseconds (1 minute)
const ESCALATION_DELAY_MS = 60 * 1000;

export const NotificationCategories = {
    REMINDER: 'REMINDER_CATEGORY',
};

export const NotificationManager = {
    /**
     * Schedule a reminder notification with optional escalation
     * 
     * For URGENT reminders on Android:
     * - Step 1: Schedule Expo notification at reminder time
     * - Step 2: Schedule native AlarmManager escalation 60s later
     */
    scheduleReminder: async (reminder: Reminder): Promise<void> => {
        const trigger = reminder.snoozedUntil?.toDate() ?? reminder.dueDate.toDate();
        const now = new Date();

        // Skip if reminder is in the past
        if (trigger <= now) {
            console.log(`[NotificationManager] Skipping past reminder: ${reminder.title}`);
            return;
        }

        const isUrgent = reminder.urgency === 'urgent';
        const channelId = Platform.OS === 'android'
            ? (isUrgent ? ANDROID_URGENT_CHANNEL_ID : ANDROID_CHANNEL_ID)
            : undefined;

        try {
            // Step 1: Schedule standard notification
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
                        isUrgent,
                    },
                    sound: true,
                    priority: isUrgent ? Notifications.AndroidNotificationPriority.MAX : undefined,
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: trigger,
                    channelId,
                },
                identifier: reminder.id,
            });

            console.log(`[NotificationManager] Scheduled notification: ${reminder.title} for ${trigger.toLocaleString()}`);

            // Step 2: Schedule native escalation for URGENT reminders (Android only)
            if (isUrgent && Platform.OS === 'android') {
                const escalationTime = trigger.getTime() + ESCALATION_DELAY_MS;

                // Clear any previous done flag (in case reminder was snoozed)
                await UrgentAlarm.clearReminderDone(reminder.id);

                // Schedule the native AlarmManager alarm
                await UrgentAlarm.scheduleEscalation(
                    escalationTime,
                    reminder.id,
                    reminder.title
                );

                console.log(`[NotificationManager] Scheduled escalation for ${new Date(escalationTime).toLocaleString()}`);
            }
        } catch (error) {
            console.error(`[NotificationManager] Failed to schedule: ${reminder.title}`, error);
        }
    },

    /**
     * Cancel all notifications and escalations for a reminder
     * Call this when a reminder is completed or deleted
     */
    cancelReminder: async (reminderId: string): Promise<void> => {
        try {
            // Cancel Expo notification
            await Notifications.cancelScheduledNotificationAsync(reminderId);

            // Cancel urgent follow-up notification if exists
            try {
                await Notifications.cancelScheduledNotificationAsync(reminderId + URGENT_ALARM_SUFFIX);
            } catch {
                // Ignore - might not exist
            }

            // Cancel native escalation (Android)
            await UrgentAlarm.cancelEscalation(reminderId);

            // Mark as done to prevent ghost alarms
            await UrgentAlarm.markReminderDone(reminderId);

            console.log(`[NotificationManager] Cancelled all for: ${reminderId}`);
        } catch (error) {
            console.error(`[NotificationManager] Failed to cancel: ${reminderId}`, error);
        }
    },

    /**
     * Handle user interaction with a reminder
     * Cancels pending escalation to prevent ghost alarms
     */
    handleInteraction: async (reminderId: string, action: 'tap' | 'complete' | 'snooze' | 'dismiss'): Promise<void> => {
        console.log(`[NotificationManager] User interaction: ${action} on ${reminderId}`);

        // Cancel native escalation immediately
        await UrgentAlarm.cancelEscalation(reminderId);

        // Mark as done in native storage (race condition prevention)
        if (action === 'complete' || action === 'dismiss') {
            await UrgentAlarm.markReminderDone(reminderId);
        }

        // Dismiss the notification from tray
        try {
            await Notifications.dismissNotificationAsync(reminderId);
        } catch {
            // Ignore - notification might already be dismissed
        }
    },

    /**
     * Reschedule a reminder (e.g., after snooze)
     * Clears done flag and schedules new notification + escalation
     */
    rescheduleReminder: async (reminder: Reminder): Promise<void> => {
        // First cancel existing notifications/escalations
        await NotificationManager.cancelReminder(reminder.id);

        // Clear done flag for fresh scheduling
        await UrgentAlarm.clearReminderDone(reminder.id);

        // Schedule anew
        await NotificationManager.scheduleReminder(reminder);
    },

    /**
     * Sync all reminders - cancel all and reschedule
     * Use sparingly as this is expensive
     */
    syncAll: async (reminders: Reminder[]): Promise<void> => {
        console.log(`[NotificationManager] Syncing ${reminders.length} reminders`);

        // Cancel all existing notifications
        await Notifications.cancelAllScheduledNotificationsAsync();

        // Reschedule active reminders
        for (const reminder of reminders) {
            if (!reminder.isCompleted) {
                await NotificationManager.scheduleReminder(reminder);
            }
        }
    },
};
