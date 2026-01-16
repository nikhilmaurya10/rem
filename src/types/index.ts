import { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

export interface RecurrenceRule {
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  interval: number; // e.g., every 2 days
  daysOfWeek?: number[]; // 0-6 for Sunday-Saturday
  endDate?: string; // ISO String
  occurrenceCount?: number;
}

// Urgency levels for reminders
export type UrgencyLevel = 'normal' | 'important' | 'urgent';

export const URGENCY_CONFIG = {
  normal: { label: 'Normal', color: '#007AFF', icon: '🔔' },
  important: { label: 'Important', color: '#FF9500', icon: '⚠️' },
  urgent: { label: 'Urgent', color: '#FF3B30', icon: '🚨' },
};

export interface Reminder {
  id: string;
  userId: string;
  title: string;
  notes?: string;
  dueDate: FirebaseFirestoreTypes.Timestamp;
  isCompleted: boolean;
  completedAt?: FirebaseFirestoreTypes.Timestamp | null;
  recurrence?: RecurrenceRule;
  snoozedUntil?: FirebaseFirestoreTypes.Timestamp | null;
  snoozeCount?: number;
  urgency?: UrgencyLevel; // Urgency level for prioritization
  createdAt: FirebaseFirestoreTypes.Timestamp;
  updatedAt: FirebaseFirestoreTypes.Timestamp;
}

export type ReminderInput = Omit<Reminder, 'id' | 'createdAt' | 'updatedAt' | 'userId'>;
