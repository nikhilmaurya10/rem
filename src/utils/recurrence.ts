import { RecurrenceRule } from '../types';

export const calculateNextDueDate = (currentDue: Date, rule: RecurrenceRule): Date => {
    const nextDate = new Date(currentDue);

    // Reset seconds/milliseconds to avoid drift if needed, but for now exact time is okay

    switch (rule.type) {
        case 'daily':
            nextDate.setDate(nextDate.getDate() + rule.interval);
            break;
        case 'weekly':
            nextDate.setDate(nextDate.getDate() + (7 * rule.interval));
            break;
        case 'monthly':
            nextDate.setMonth(nextDate.getMonth() + rule.interval);
            break;
        case 'custom':
            // Basic custom implementation, same as daily for now logic-wise if interval is days
            nextDate.setDate(nextDate.getDate() + rule.interval);
            break;
    }

    return nextDate;
};
