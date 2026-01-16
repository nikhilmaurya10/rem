import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { collections } from './firebase';
import { Reminder, ReminderInput } from '../types';

// Helper to remove undefined values (Firestore doesn't accept undefined)
const cleanObject = (obj: Record<string, any>): Record<string, any> => {
    return Object.fromEntries(
        Object.entries(obj).filter(([_, v]) => v !== undefined)
    );
};

export const ReminderService = {
    // Subscribe to reminders
    subscribeToReminders: (userId: string, onUpdate: (reminders: Reminder[]) => void) => {
        return collections.reminders(userId)
            .orderBy('dueDate', 'asc')
            .onSnapshot(
                (snapshot) => {
                    const reminders = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data(),
                    })) as Reminder[];
                    onUpdate(reminders);
                },
                (error) => {
                    console.error('Error listening to reminders:', error);
                }
            );
    },

    // Add a new reminder
    addReminder: async (userId: string, reminder: ReminderInput) => {
        const timestamp = firestore.FieldValue.serverTimestamp();
        const cleanedData = cleanObject({
            ...reminder,
            createdAt: timestamp,
            updatedAt: timestamp,
        });
        await collections.reminders(userId).add(cleanedData);
    },

    // Update a reminder
    updateReminder: async (userId: string, reminderId: string, updates: Partial<Reminder>) => {
        await collections.reminders(userId).doc(reminderId).update({
            ...updates,
            updatedAt: firestore.FieldValue.serverTimestamp(),
        });
    },

    // Delete a reminder
    deleteReminder: async (userId: string, reminderId: string) => {
        await collections.reminders(userId).doc(reminderId).delete();
    },

    // Mark as complete (basic version, recurrence logic will be handled in separate controller or cloud function, 
    // but for now we'll do client-side recurrence handling in the Context/Controller)
    toggleComplete: async (userId: string, reminderId: string, isCompleted: boolean) => {
        await collections.reminders(userId).doc(reminderId).update({
            isCompleted,
            completedAt: isCompleted ? firestore.FieldValue.serverTimestamp() : null,
            updatedAt: firestore.FieldValue.serverTimestamp(),
        });
    }
};
