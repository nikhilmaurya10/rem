import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, Platform, Keyboard, Alert, ScrollView } from 'react-native';
import { useReminders } from '../context/ReminderContext';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import firestore from '@react-native-firebase/firestore';
import DateTimePicker from '@react-native-community/datetimepicker';
import { RecurrenceRule, UrgencyLevel, URGENCY_CONFIG } from '../types';

const AddReminderScreen = () => {
    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [date, setDate] = useState(new Date(Date.now() + 60 * 1000)); // Default: 1 min from now
    const [showPicker, setShowPicker] = useState(false);
    const [mode, setMode] = useState<'date' | 'time'>('date');
    const [recurrence, setRecurrence] = useState<RecurrenceRule | undefined>(undefined);
    const [urgency, setUrgency] = useState<UrgencyLevel>('normal');
    const [saving, setSaving] = useState(false);
    const [showRecurrenceModal, setShowRecurrenceModal] = useState(false);

    const { addReminder, user } = useReminders();
    const navigation = useNavigation();

    const handleSave = async () => {
        if (!title.trim()) {
            Alert.alert('Title Required', 'Please enter a title for the reminder.');
            return;
        }
        if (!user) {
            Alert.alert('Not Signed In', 'Please wait while we sign you in...');
            return;
        }
        if (saving) return;

        try {
            setSaving(true);
            Keyboard.dismiss();
            await addReminder({
                title: title.trim(),
                notes: notes.trim() || undefined,
                isCompleted: false,
                dueDate: firestore.Timestamp.fromDate(date),
                recurrence: recurrence || undefined,
                urgency: urgency,
            });
            navigation.goBack();
        } catch (error: any) {
            Alert.alert('Error', error?.message || 'Failed to save reminder.');
            setSaving(false);
        }
    };

    const toggleRecurrence = (type: 'daily' | 'weekly' | 'monthly' | 'none') => {
        if (type === 'none') {
            setRecurrence(undefined);
        } else {
            setRecurrence({ type, interval: 1 });
        }
        setShowRecurrenceModal(false);
    };

    const formatDate = (d: Date) => {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        if (d.toDateString() === today.toDateString()) {
            return `Today at ${timeStr}`;
        } else if (d.toDateString() === tomorrow.toDateString()) {
            return `Tomorrow at ${timeStr}`;
        } else {
            return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ` at ${timeStr}`;
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Text style={styles.cancelButton}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>New Reminder</Text>
                <TouchableOpacity onPress={handleSave} disabled={saving} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Text style={[styles.saveButton, saving && styles.saveButtonDisabled]}>
                        {saving ? 'Saving...' : 'Add'}
                    </Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Title Input Card */}
                <View style={styles.card}>
                    <TextInput
                        style={styles.titleInput}
                        placeholder="Title"
                        placeholderTextColor="#6C6C70"
                        value={title}
                        onChangeText={setTitle}
                        autoFocus
                        multiline
                    />
                    <View style={styles.separator} />
                    <TextInput
                        style={styles.notesInput}
                        placeholder="Notes"
                        placeholderTextColor="#6C6C70"
                        value={notes}
                        onChangeText={setNotes}
                        multiline
                        numberOfLines={3}
                    />
                </View>

                {/* Details Card */}
                <View style={styles.card}>
                    {/* Date & Time Row */}
                    <TouchableOpacity
                        style={styles.row}
                        onPress={() => {
                            setMode('date');
                            setShowPicker(true);
                        }}
                    >
                        <View style={styles.rowLeft}>
                            <View style={[styles.iconBg, { backgroundColor: '#FF3B30' }]}>
                                <Text style={styles.icon}>📅</Text>
                            </View>
                            <Text style={styles.rowLabel}>Date & Time</Text>
                        </View>
                        <Text style={styles.rowValue}>{formatDate(date)}</Text>
                    </TouchableOpacity>

                    {showPicker && (
                        <DateTimePicker
                            value={date}
                            mode={mode}
                            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                            onChange={(event, selectedDate) => {
                                if (Platform.OS === 'android') {
                                    setShowPicker(false);
                                    if (event.type === 'set' && selectedDate) {
                                        if (mode === 'date') {
                                            setDate(selectedDate);
                                            setMode('time');
                                            setShowPicker(true);
                                        } else {
                                            const newDate = new Date(date);
                                            newDate.setHours(selectedDate.getHours());
                                            newDate.setMinutes(selectedDate.getMinutes());
                                            setDate(newDate);
                                        }
                                    }
                                } else {
                                    if (selectedDate) setDate(selectedDate);
                                }
                            }}
                        />
                    )}

                    <View style={styles.separator} />

                    {/* Repeat Row */}
                    <TouchableOpacity style={styles.row} onPress={() => setShowRecurrenceModal(true)}>
                        <View style={styles.rowLeft}>
                            <View style={[styles.iconBg, { backgroundColor: '#8E8E93' }]}>
                                <Text style={styles.icon}>🔁</Text>
                            </View>
                            <Text style={styles.rowLabel}>Repeat</Text>
                        </View>
                        <Text style={styles.rowValue}>
                            {recurrence ? recurrence.type.charAt(0).toUpperCase() + recurrence.type.slice(1) : 'Never'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Priority Card */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Priority</Text>
                    <View style={styles.priorityContainer}>
                        {(['normal', 'important', 'urgent'] as UrgencyLevel[]).map((level) => {
                            const config = URGENCY_CONFIG[level];
                            const isSelected = urgency === level;
                            return (
                                <TouchableOpacity
                                    key={level}
                                    style={[
                                        styles.priorityButton,
                                        isSelected && { backgroundColor: config.color, borderColor: config.color }
                                    ]}
                                    onPress={() => setUrgency(level)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.priorityIcon}>{config.icon}</Text>
                                    <Text style={[
                                        styles.priorityLabel,
                                        isSelected && styles.priorityLabelActive
                                    ]}>
                                        {config.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>
            </ScrollView>

            {/* Recurrence Modal */}
            <Modal visible={showRecurrenceModal} transparent animationType="slide">
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowRecurrenceModal(false)}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHandle} />
                        <Text style={styles.modalTitle}>Repeat</Text>
                        {[
                            { type: 'none', label: 'Never' },
                            { type: 'daily', label: 'Daily' },
                            { type: 'weekly', label: 'Weekly' },
                            { type: 'monthly', label: 'Monthly' },
                        ].map((option) => (
                            <TouchableOpacity
                                key={option.type}
                                style={styles.modalOption}
                                onPress={() => toggleRecurrence(option.type as any)}
                            >
                                <Text style={styles.modalOptionText}>{option.label}</Text>
                                {((option.type === 'none' && !recurrence) ||
                                    (recurrence?.type === option.type)) && (
                                        <Text style={styles.checkmark}>✓</Text>
                                    )}
                            </TouchableOpacity>
                        ))}
                    </View>
                </TouchableOpacity>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 0.5,
        borderBottomColor: '#2C2C2E',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    cancelButton: {
        fontSize: 17,
        color: '#007AFF',
    },
    saveButton: {
        fontSize: 17,
        fontWeight: '600',
        color: '#007AFF',
    },
    saveButtonDisabled: {
        opacity: 0.5,
    },
    content: {
        flex: 1,
        padding: 16,
    },
    card: {
        backgroundColor: '#1C1C1E',
        borderRadius: 12,
        marginBottom: 20,
        overflow: 'hidden',
    },
    titleInput: {
        fontSize: 17,
        color: '#FFFFFF',
        padding: 16,
        minHeight: 50,
    },
    notesInput: {
        fontSize: 15,
        color: '#FFFFFF',
        padding: 16,
        paddingTop: 12,
        minHeight: 60,
    },
    separator: {
        height: 0.5,
        backgroundColor: '#3A3A3C',
        marginLeft: 16,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
        minHeight: 52,
    },
    rowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconBg: {
        width: 30,
        height: 30,
        borderRadius: 6,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    icon: {
        fontSize: 16,
    },
    rowLabel: {
        fontSize: 17,
        color: '#FFFFFF',
    },
    rowValue: {
        fontSize: 17,
        color: '#8E8E93',
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: '#8E8E93',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 12,
    },
    priorityContainer: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        paddingBottom: 16,
        gap: 8,
    },
    priorityButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        backgroundColor: '#2C2C2E',
        borderWidth: 1.5,
        borderColor: '#3A3A3C',
    },
    priorityIcon: {
        fontSize: 14,
        marginRight: 6,
    },
    priorityLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: '#8E8E93',
    },
    priorityLabelActive: {
        color: '#FFFFFF',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#2C2C2E',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        paddingBottom: 34,
    },
    modalHandle: {
        width: 36,
        height: 5,
        backgroundColor: '#6C6C70',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 8,
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 16,
    },
    modalOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderTopWidth: 0.5,
        borderTopColor: '#3A3A3C',
    },
    modalOptionText: {
        fontSize: 17,
        color: '#FFFFFF',
    },
    checkmark: {
        fontSize: 17,
        color: '#007AFF',
        fontWeight: '600',
    },
});

export default AddReminderScreen;
