import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Reminder, URGENCY_CONFIG } from '../types';
import { getTimeUntilString, isOverdue } from '../utils/reminderHelpers';
import SwipeableRow from './SwipeableRow';

interface Props {
    reminder: Reminder;
    onComplete: () => void;
    onDelete: () => void;
}

const ReminderCard: React.FC<Props> = ({ reminder, onComplete, onDelete }) => {
    const dueDate = reminder.dueDate?.toDate();
    const timeUntil = dueDate ? getTimeUntilString(dueDate) : '';
    const overdue = dueDate ? isOverdue(dueDate) : false;
    const urgencyConfig = URGENCY_CONFIG[reminder.urgency || 'normal'];

    return (
        <SwipeableRow
            onSwipeRight={onComplete}
            onSwipeLeft={onDelete}
            isCompleted={reminder.isCompleted}
        >
            <View style={[styles.card, reminder.isCompleted && styles.completedCard]}>
                {/* Title Row with urgency dot */}
                <View style={styles.titleRow}>
                    <View style={[styles.urgencyDot, { backgroundColor: urgencyConfig.color }]} />
                    <Text style={[styles.title, reminder.isCompleted && styles.completedText]} numberOfLines={2}>
                        {reminder.title}
                    </Text>
                    {reminder.recurrence && (
                        <Text style={styles.recurrenceBadge}>↻</Text>
                    )}
                </View>

                {/* Time indicator */}
                <Text style={[
                    styles.timeIndicator,
                    overdue && !reminder.isCompleted && styles.overdueText
                ]}>
                    {reminder.isCompleted ? 'Completed' : timeUntil}
                </Text>

                {/* Snoozed indicator */}
                {reminder.snoozedUntil && !reminder.isCompleted && (
                    <Text style={styles.snoozedText}>
                        😴 Snoozed until {reminder.snoozedUntil.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                )}
            </View>
        </SwipeableRow>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#1C1C1E',
        borderRadius: 12,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#2C2C2E',
    },
    completedCard: {
        opacity: 0.5,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    urgencyDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 10,
    },
    title: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
        flex: 1,
    },
    completedText: {
        textDecorationLine: 'line-through',
        color: '#8E8E93',
    },
    recurrenceBadge: {
        fontSize: 16,
        color: '#007AFF',
        marginLeft: 8,
    },
    timeIndicator: {
        fontSize: 14,
        color: '#8E8E93',
        marginTop: 6,
    },
    overdueText: {
        color: '#FF3B30',
    },
    snoozedText: {
        fontSize: 12,
        color: '#FF9500',
        marginTop: 4,
    },
});

export default ReminderCard;
