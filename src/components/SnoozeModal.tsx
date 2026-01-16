import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, KeyboardAvoidingView, Platform } from 'react-native';

interface SnoozeModalProps {
    visible: boolean;
    onClose: () => void;
    onSnooze: (minutes: number) => void;
    reminderTitle: string;
}

const PRESETS = [
    { label: '5m', value: 5 },
    { label: '10m', value: 10 },
    { label: '15m', value: 15 },
    { label: '30m', value: 30 },
    { label: '1h', value: 60 },
];

const SnoozeModal: React.FC<SnoozeModalProps> = ({
    visible,
    onClose,
    onSnooze,
    reminderTitle,
}) => {
    const [customMinutes, setCustomMinutes] = useState('');

    const handlePreset = (minutes: number) => {
        onSnooze(minutes);
        onClose();
    };

    const handleCustomSnooze = () => {
        const minutes = parseInt(customMinutes, 10);
        if (minutes > 0 && minutes <= 1440) { // Max 24 hours
            onSnooze(minutes);
            setCustomMinutes('');
            onClose();
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.overlay}
            >
                <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />

                <View style={styles.container}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Snooze Reminder</Text>
                        <Text style={styles.reminderTitle} numberOfLines={2}>{reminderTitle}</Text>
                    </View>

                    <View style={styles.presets}>
                        {PRESETS.map((preset) => (
                            <TouchableOpacity
                                key={preset.value}
                                style={styles.presetButton}
                                onPress={() => handlePreset(preset.value)}
                            >
                                <Text style={styles.presetText}>{preset.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.customSection}>
                        <Text style={styles.customLabel}>Custom time (minutes)</Text>
                        <View style={styles.customInputRow}>
                            <TextInput
                                style={styles.customInput}
                                placeholder="Enter minutes"
                                placeholderTextColor="#6C6C70"
                                value={customMinutes}
                                onChangeText={setCustomMinutes}
                                keyboardType="number-pad"
                                maxLength={4}
                            />
                            <TouchableOpacity
                                style={[
                                    styles.customButton,
                                    !customMinutes && styles.customButtonDisabled
                                ]}
                                onPress={handleCustomSnooze}
                                disabled={!customMinutes}
                            >
                                <Text style={styles.customButtonText}>Snooze</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                        <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    container: {
        backgroundColor: '#1C1C1E',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingTop: 24,
        paddingBottom: 40,
        paddingHorizontal: 20,
    },
    header: {
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 20,
        fontWeight: '600',
        color: '#FFFFFF',
        marginBottom: 8,
    },
    reminderTitle: {
        fontSize: 15,
        color: '#8E8E93',
        textAlign: 'center',
    },
    presets: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    presetButton: {
        flex: 1,
        backgroundColor: '#2C2C2E',
        borderRadius: 12,
        paddingVertical: 14,
        marginHorizontal: 4,
        alignItems: 'center',
    },
    presetText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#0A84FF',
    },
    customSection: {
        marginBottom: 16,
    },
    customLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#8E8E93',
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    customInputRow: {
        flexDirection: 'row',
        gap: 12,
    },
    customInput: {
        flex: 1,
        backgroundColor: '#2C2C2E',
        borderRadius: 12,
        padding: 14,
        fontSize: 17,
        color: '#FFFFFF',
    },
    customButton: {
        backgroundColor: '#0A84FF',
        borderRadius: 12,
        paddingHorizontal: 20,
        justifyContent: 'center',
    },
    customButtonDisabled: {
        opacity: 0.5,
    },
    customButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    cancelButton: {
        backgroundColor: '#3A3A3C',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    cancelText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
});

export default SnoozeModal;
