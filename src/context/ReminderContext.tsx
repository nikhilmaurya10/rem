import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { Reminder } from '../types';
import { ReminderService } from '../services/reminderService';
import { observeAuthState } from '../services/firebase';
import { NotificationActions, NotificationService, getProgressiveSnoozeDuration } from '../services/notificationService';
import { UrgentAlarm } from '../services/urgentAlarm';
import * as Notifications from 'expo-notifications';
import firestore from '@react-native-firebase/firestore';
import { calculateNextDueDate } from '../utils/recurrence';

interface ReminderContextType {
    reminders: Reminder[];
    loading: boolean;
    user: any | null;
    addReminder: (reminder: any) => Promise<void>;
    updateReminder: (id: string, updates: any) => Promise<void>;
    deleteReminder: (id: string) => Promise<void>;
    toggleComplete: (id: string, isCompleted: boolean) => Promise<void>;
    snoozeReminder: (id: string, minutes: number) => Promise<void>;
}

const ReminderContext = createContext<ReminderContextType | undefined>(undefined);

export const ReminderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<any | null>(null);
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [loading, setLoading] = useState(true);
    const userRef = useRef(user);

    useEffect(() => { userRef.current = user; }, [user]);

    // Auth Listener - No longer auto signs in anonymously
    useEffect(() => {
        const unsubscribe = observeAuthState((currentUser) => {
            setUser(currentUser);
            if (!currentUser) {
                // User is not authenticated - clear reminders and loading
                setReminders([]);
                setLoading(false);
            }
        });
        return unsubscribe;
    }, []);

    // Sync Listener
    useEffect(() => {
        if (!user) {
            setReminders([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        // Initialize notification channel (required for Android 8+)
        NotificationService.initialize().then(() => {
            // Request permissions
            NotificationService.requestPermissions().then((granted) => {
                if (granted) NotificationService.setupCategories();
            });
        });

        const unsubscribe = ReminderService.subscribeToReminders(user.uid, (data) => {
            setReminders(data);
            setLoading(false);
            NotificationService.syncNotifications(data);
        });

        return () => unsubscribe();
    }, [user]);

    // Notification Response Listener
    useEffect(() => {
        const subscription = Notifications.addNotificationResponseReceivedListener(async (response) => {
            const actionId = response.actionIdentifier;
            const data = response.notification.request.content.data as {
                reminderId?: string;
                userId?: string;
                urgency?: string;
                isUrgentAlarm?: boolean;
                isCountdown?: boolean;
            };
            const reminderId = data?.reminderId;

            if (!reminderId) {
                // Native alarm notifications don't have reminderId in the same format
                // This is expected for alarm notifications, so just silently return
                console.log('[ReminderContext] Notification without reminderId, skipping');
                return;
            }

            const currentUser = userRef.current;
            if (!currentUser) {
                console.warn('User not authenticated, ignoring notification action');
                return;
            }

            // Check if this is an urgent reminder - if user tapped the notification, show alarm screen
            const isUrgentReminder = data?.urgency === 'urgent' || data?.isUrgentAlarm;
            const isTapAction = actionId === Notifications.DEFAULT_ACTION_IDENTIFIER;

            if (isUrgentReminder && isTapAction && Platform.OS === 'android') {
                // User tapped on urgent notification - show the alarm screen
                console.log('[Notification] Urgent notification tapped, showing alarm screen');
                try {
                    const doc = await firestore().collection('users').doc(currentUser.uid).collection('reminders').doc(reminderId).get();
                    if (doc.exists()) {
                        const reminderData = doc.data();
                        const reminderTitle = reminderData?.title || 'Urgent Reminder';
                        await UrgentAlarm.showNativeAlarm(reminderId, reminderTitle);
                    }
                } catch (error) {
                    console.error('[Notification] Failed to show alarm screen:', error);
                }
                return; // Don't cancel alarm or dismiss - let the alarm screen handle it
            }

            // For non-urgent notifications or action buttons, proceed with normal handling
            // Always dismiss the notification first
            await NotificationService.dismissAllForReminder(reminderId);
            console.log('[Notification] Dismissed notification for:', reminderId);

            // Cancel native escalation and mark as done to prevent ghost alarms (Android)
            if (Platform.OS === 'android') {
                try {
                    await UrgentAlarm.cancelEscalation(reminderId);
                    await UrgentAlarm.markReminderDone(reminderId);
                    console.log('[Notification] Cancelled native escalation for:', reminderId);
                } catch (error) {
                    console.warn('[Notification] Failed to cancel native escalation:', error);
                }
            }

            if (actionId === NotificationActions.COMPLETE) {
                // Fetch latest reminder state to check recurrence
                const doc = await firestore().collection('users').doc(currentUser.uid).collection('reminders').doc(reminderId).get();
                if (doc.exists()) {
                    const rData = { id: doc.id, ...doc.data() } as Reminder;
                    await handleCompletion(currentUser.uid, rData, true);
                }
            } else if (actionId === NotificationActions.SNOOZE_AUTO) {
                // Fetch current reminder to get snoozeCount
                const doc = await firestore().collection('users').doc(currentUser.uid).collection('reminders').doc(reminderId).get();
                if (doc.exists()) {
                    const rData = doc.data();
                    const reminderTitle = rData?.title || 'Reminder';
                    const currentSnoozeCount = rData?.snoozeCount || 0;
                    const snoozeDuration = getProgressiveSnoozeDuration(currentSnoozeCount);

                    const snoozeDate = new Date();
                    snoozeDate.setMinutes(snoozeDate.getMinutes() + snoozeDuration);

                    console.log(`[Notification] Snoozing for ${snoozeDuration} min (count: ${currentSnoozeCount})`);

                    await ReminderService.updateReminder(currentUser.uid, reminderId, {
                        snoozedUntil: firestore.Timestamp.fromDate(snoozeDate),
                        snoozeCount: currentSnoozeCount + 1,
                    });

                    // Show countdown notification
                    await NotificationService.scheduleCountdownNotification(reminderId, reminderTitle, snoozeDate);
                }
            } else if (actionId === NotificationActions.SNOOZE_CUSTOM) {
                // Custom snooze - snooze for 5 minutes by default
                const doc = await firestore().collection('users').doc(currentUser.uid).collection('reminders').doc(reminderId).get();
                if (doc.exists()) {
                    const rData = doc.data();
                    const reminderTitle = rData?.title || 'Reminder';
                    const currentSnoozeCount = rData?.snoozeCount || 0;
                    const snoozeDuration = 5; // Default 5 minutes for Edit action

                    const snoozeDate = new Date();
                    snoozeDate.setMinutes(snoozeDate.getMinutes() + snoozeDuration);

                    console.log(`[Notification] Custom snooze for ${snoozeDuration} min (Edit button)`);

                    await ReminderService.updateReminder(currentUser.uid, reminderId, {
                        snoozedUntil: firestore.Timestamp.fromDate(snoozeDate),
                        snoozeCount: currentSnoozeCount + 1,
                    });

                    // Show countdown notification
                    await NotificationService.scheduleCountdownNotification(reminderId, reminderTitle, snoozeDate);
                }
            }
        });
        return () => subscription.remove();
    }, []);

    const handleCompletion = async (uid: string, reminder: Reminder, isCompleted: boolean) => {
        if (isCompleted) {
            await ReminderService.toggleComplete(uid, reminder.id, true);
            if (reminder.recurrence) {
                const nextDate = calculateNextDueDate(reminder.dueDate.toDate(), reminder.recurrence);
                await ReminderService.addReminder(uid, {
                    title: reminder.title,
                    notes: reminder.notes,
                    dueDate: firestore.Timestamp.fromDate(nextDate),
                    isCompleted: false,
                    recurrence: reminder.recurrence,
                });
            }
        } else {
            await ReminderService.toggleComplete(uid, reminder.id, false);
        }
    };

    const addReminder = async (data: any): Promise<void> => {
        if (!user) {
            throw new Error('User not authenticated');
        }
        await ReminderService.addReminder(user.uid, data);
    };

    const updateReminder = async (id: string, updates: any) => {
        if (!user) return;
        await ReminderService.updateReminder(user.uid, id, updates);
    };

    const deleteReminder = async (id: string) => {
        if (!user) return;
        await ReminderService.deleteReminder(user.uid, id);
    };

    const toggleComplete = async (id: string, isCompleted: boolean) => {
        if (!user) return;
        const reminder = reminders.find(r => r.id === id);
        if (reminder) {
            // Dismiss any notifications for this reminder when completing
            if (isCompleted) {
                await NotificationService.dismissAllForReminder(id);
            }
            await handleCompletion(user.uid, reminder, isCompleted);
        }
    };

    const snoozeReminder = async (id: string, minutes: number) => {
        if (!user) return;
        const reminder = reminders.find(r => r.id === id);
        if (!reminder) return;

        // Dismiss current notifications
        await NotificationService.dismissAllForReminder(id);

        const snoozeDate = new Date();
        snoozeDate.setMinutes(snoozeDate.getMinutes() + minutes);

        const currentSnoozeCount = reminder.snoozeCount || 0;

        await ReminderService.updateReminder(user.uid, id, {
            snoozedUntil: firestore.Timestamp.fromDate(snoozeDate),
            snoozeCount: currentSnoozeCount + 1,
        });

        // Show countdown notification
        await NotificationService.scheduleCountdownNotification(id, reminder.title, snoozeDate);
        console.log(`[Reminder] Snoozed "${reminder.title}" for ${minutes} min`);
    };

    return (
        <ReminderContext.Provider value={{ reminders, loading, user, addReminder, updateReminder, deleteReminder, toggleComplete, snoozeReminder }}>
            {children}
        </ReminderContext.Provider>
    );
};

export const useReminders = () => {
    const context = useContext(ReminderContext);
    if (!context) throw new Error('useReminders must be used within a ReminderProvider');
    return context;
};
