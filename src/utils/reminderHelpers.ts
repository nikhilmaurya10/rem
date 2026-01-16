import { Reminder } from '../types';

// Get relative time string for due date
export const getTimeUntilString = (dueDate: Date, now: Date = new Date()): string => {
    const diffMs = dueDate.getTime() - now.getTime();
    const diffMins = Math.round(diffMs / (1000 * 60));
    const diffHours = Math.round(diffMs / (1000 * 60 * 60));
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    // Overdue
    if (diffMs < 0) {
        const absMins = Math.abs(diffMins);
        const absHours = Math.abs(diffHours);
        const absDays = Math.abs(diffDays);

        if (absMins === 0) return 'Due now';
        if (absMins < 60) return `Overdue by ${absMins} min`;
        if (absHours < 24) return `Overdue by ${absHours} hour${absHours > 1 ? 's' : ''}`;
        return `Overdue by ${absDays} day${absDays > 1 ? 's' : ''}`;
    }

    // Due now (within 1 min)
    if (diffMins === 0) return 'Due now';

    // Future
    if (diffMins < 60) return `Due in ${diffMins} min`;
    if (diffHours < 24) return `Due in ${diffHours} hour${diffHours > 1 ? 's' : ''}`;
    if (diffDays === 1) {
        return `Tomorrow at ${dueDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    if (diffDays <= 7) return `Due in ${diffDays} days`;
    return `Due on ${dueDate.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
};

// Check if date is today
export const isToday = (date: Date): boolean => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
};

// Check if date is overdue (any amount)
export const isOverdue = (date: Date): boolean => {
    return date.getTime() < Date.now();
};

// Check if date is overdue by more than threshold (for overdue section - 5 min)
export const isOverdueForSection = (date: Date, thresholdMinutes: number = 5): boolean => {
    const diffMs = Date.now() - date.getTime();
    return diffMs > thresholdMinutes * 60 * 1000;
};

// Section type for grouping
export type ReminderSection = {
    title: string;
    color: string;
    data: Reminder[];
};

// Group reminders into sections for Active tab
export const groupActiveReminders = (reminders: Reminder[]): ReminderSection[] => {
    const sections: ReminderSection[] = [];

    // Filter only active (non-completed) reminders
    const active = reminders.filter(r => !r.isCompleted);

    // Overdue (5+ min overdue only - less than 5 min stays in original section)
    const overdue = active.filter(r => isOverdueForSection(r.dueDate.toDate(), 5));
    if (overdue.length > 0) {
        sections.push({ title: 'Overdue', color: '#FF3B30', data: overdue });
    }

    // Not significantly overdue (less than 5 min overdue OR not overdue at all)
    const notSignificantlyOverdue = active.filter(r => !isOverdueForSection(r.dueDate.toDate(), 5));

    // Urgent (includes slightly overdue urgent items)
    const urgent = notSignificantlyOverdue.filter(r => r.urgency === 'urgent');
    if (urgent.length > 0) {
        sections.push({ title: 'Urgent', color: '#FF3B30', data: urgent });
    }

    // Important (includes slightly overdue important items)
    const important = notSignificantlyOverdue.filter(r => r.urgency === 'important');
    if (important.length > 0) {
        sections.push({ title: 'Important', color: '#FF9500', data: important });
    }

    // Today (normal urgency or undefined, includes slightly overdue)
    const today = notSignificantlyOverdue.filter(r =>
        isToday(r.dueDate.toDate()) &&
        (r.urgency === 'normal' || !r.urgency)
    );
    if (today.length > 0) {
        sections.push({ title: 'Today', color: '#007AFF', data: today });
    }

    // Upcoming (normal urgency, not today, not overdue)
    const upcoming = notSignificantlyOverdue.filter(r => {
        const due = r.dueDate.toDate();
        return !isToday(due) && !isOverdue(due) && (r.urgency === 'normal' || !r.urgency);
    });
    if (upcoming.length > 0) {
        sections.push({ title: 'Upcoming', color: '#8E8E93', data: upcoming });
    }

    return sections;
};

// Group completed reminders by date
export const groupCompletedReminders = (reminders: Reminder[]): ReminderSection[] => {
    const completed = reminders.filter(r => r.isCompleted);

    if (completed.length === 0) return [];

    // Sort by completedAt descending
    completed.sort((a, b) => {
        const aTime = a.completedAt?.toDate().getTime() || 0;
        const bTime = b.completedAt?.toDate().getTime() || 0;
        return bTime - aTime;
    });

    // For now, just return all completed in one section
    // Can be expanded to group by date (Today, Yesterday, This Week, etc.)
    return [{ title: 'Completed', color: '#34C759', data: completed }];
};
