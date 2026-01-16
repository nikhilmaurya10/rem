import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Reminder } from '../types';
import { ReminderService } from '../services/reminderService';
import { observeAuthState } from '../services/firebase';
import { NotificationActions, NotificationService, getProgressiveSnoozeDuration } from '../services/notificationService';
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
            const data = response.notification.request.content.data as { reminderId?: string; userId?: string };
            const reminderId = data?.reminderId;

            if (!reminderId) {
                console.warn('Notification missing reminderId');
                return;
            }

            const currentUser = userRef.current;
            if (!currentUser) {
                console.warn('User not authenticated, ignoring notification action');
                return;
            }

            // Dismiss the notification after any action
            await NotificationService.cancelReminder(reminderId);
            console.log('[Notification] Dismissed notification for:', reminderId);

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

                    // Send confirmation notification
                    await Notifications.scheduleNotificationAsync({
                        content: {
                            title: '😴 Snoozed',
                            body: `"${reminderTitle}" will remind you in ${snoozeDuration} min`,
                            sound: false, // Silent confirmation
                        },
                        trigger: null, // Immediate
                    });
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
            await handleCompletion(user.uid, reminder, isCompleted);
        }
    };

    return (
        <ReminderContext.Provider value={{ reminders, loading, user, addReminder, updateReminder, deleteReminder, toggleComplete }}>
            {children}
        </ReminderContext.Provider>
    );
};

export const useReminders = () => {
    const context = useContext(ReminderContext);
    if (!context) throw new Error('useReminders must be used within a ReminderProvider');
    return context;
};
