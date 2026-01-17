import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Animated,
    Vibration,
    Platform,
    BackHandler,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { UrgentAlarm } from '../services/urgentAlarm';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';

interface StandaloneUrgentAlarmProps {
    reminderId?: string;
    reminderTitle?: string;
}

/**
 * Standalone Urgent Alarm Screen for use with native UrgentAlarmActivity.
 * 
 * This component is rendered by the native activity when an alarm fires,
 * independent of the main app navigation. It handles snooze and complete
 * actions directly via Firestore and native module calls.
 */
const StandaloneUrgentAlarmScreen: React.FC<StandaloneUrgentAlarmProps> = ({
    reminderId: propReminderId,
    reminderTitle: propReminderTitle,
}) => {
    // Get initial props from native activity (passed via intent extras)
    const [reminderId] = useState(propReminderId);
    const [reminderTitle] = useState(propReminderTitle || 'Urgent Reminder');
    const [isProcessing, setIsProcessing] = useState(false);

    const pulseAnim = useRef(new Animated.Value(1)).current;
    const glowAnim = useRef(new Animated.Value(0)).current;

    // Block back button/gesture - user must use buttons
    useEffect(() => {
        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
            // Return true to prevent default back behavior
            return true;
        });

        return () => backHandler.remove();
    }, []);

    useEffect(() => {
        // Start pulsing animation
        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.15,
                    duration: 500,
                    useNativeDriver: false,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 500,
                    useNativeDriver: false,
                }),
            ])
        );

        // Glow animation
        const glowLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(glowAnim, {
                    toValue: 1,
                    duration: 800,
                    useNativeDriver: false,
                }),
                Animated.timing(glowAnim, {
                    toValue: 0,
                    duration: 800,
                    useNativeDriver: false,
                }),
            ])
        );

        pulseLoop.start();
        glowLoop.start();

        // Continuous vibration pattern
        const vibrationPattern = Platform.OS === 'android'
            ? [0, 500, 200, 500]
            : [0, 500];

        const vibrationInterval = setInterval(() => {
            Vibration.vibrate(vibrationPattern);
        }, 1500);

        return () => {
            pulseLoop.stop();
            glowLoop.stop();
            clearInterval(vibrationInterval);
            Vibration.cancel();
        };
    }, [pulseAnim, glowAnim]);

    const closeActivity = async () => {
        // Stop vibration
        Vibration.cancel();

        if (Platform.OS === 'android') {
            // Cancel the alarm notification (stops sound/vibration)
            try {
                await UrgentAlarm.cancelAlarmNotification();
            } catch (error) {
                console.warn('[StandaloneAlarm] Failed to cancel notification:', error);
            }

            // Try to finish the activity properly, fall back to exitApp
            try {
                await UrgentAlarm.finishAlarmActivity();
            } catch (error) {
                // Fallback: use exitApp which closes the current activity
                BackHandler.exitApp();
            }
        }
    };

    const handleSnooze = async () => {
        if (isProcessing) return;
        setIsProcessing(true);

        try {
            if (reminderId) {
                // Mark as done in native to prevent ghost alarms during snooze period
                await UrgentAlarm.markReminderDone(reminderId);
                await UrgentAlarm.cancelEscalation(reminderId);

                // Update Firestore with snooze
                const user = auth().currentUser;
                if (user) {
                    const snoozeDate = new Date();
                    snoozeDate.setMinutes(snoozeDate.getMinutes() + 5);

                    const reminderRef = firestore()
                        .collection('users')
                        .doc(user.uid)
                        .collection('reminders')
                        .doc(reminderId);

                    const doc = await reminderRef.get();
                    if (doc.exists()) {
                        const currentSnoozeCount = doc.data()?.snoozeCount || 0;
                        await reminderRef.update({
                            snoozedUntil: firestore.Timestamp.fromDate(snoozeDate),
                            snoozeCount: currentSnoozeCount + 1,
                        });
                    }
                }

                console.log('[StandaloneAlarm] Snoozed:', reminderId);
            }
        } catch (error) {
            console.error('[StandaloneAlarm] Error snoozing:', error);
        } finally {
            await closeActivity();
        }
    };

    const handleComplete = async () => {
        if (isProcessing) return;
        setIsProcessing(true);

        try {
            if (reminderId) {
                // Mark as done in native storage
                await UrgentAlarm.markReminderDone(reminderId);
                await UrgentAlarm.cancelEscalation(reminderId);

                // Update Firestore - mark as complete
                const user = auth().currentUser;
                if (user) {
                    const reminderRef = firestore()
                        .collection('users')
                        .doc(user.uid)
                        .collection('reminders')
                        .doc(reminderId);

                    await reminderRef.update({
                        isCompleted: true,
                        completedAt: firestore.Timestamp.now(),
                    });
                }

                console.log('[StandaloneAlarm] Completed:', reminderId);
            }
        } catch (error) {
            console.error('[StandaloneAlarm] Error completing:', error);
        } finally {
            await closeActivity();
        }
    };

    const glowOpacity = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.3, 0.8],
    });

    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
                <View style={styles.content}>
                    {/* Urgent Badge */}
                    <View style={styles.urgentBadge}>
                        <Text style={styles.urgentBadgeText}>🚨 URGENT</Text>
                    </View>

                    {/* Pulsing Bell Icon */}
                    <View style={styles.iconContainer}>
                        <Animated.View
                            style={[
                                styles.glowRing,
                                {
                                    opacity: glowOpacity,
                                    transform: [{ scale: pulseAnim }],
                                },
                            ]}
                        />
                        <Animated.View
                            style={[
                                styles.iconCircle,
                                { transform: [{ scale: pulseAnim }] },
                            ]}
                        >
                            <Text style={styles.iconText}>🔔</Text>
                        </Animated.View>
                    </View>

                    {/* Reminder Title */}
                    <Text style={styles.title} numberOfLines={3}>
                        {reminderTitle}
                    </Text>

                    <Text style={styles.subtitle}>
                        This reminder requires your immediate attention
                    </Text>
                </View>

                {/* Action Buttons */}
                <View style={styles.actions}>
                    <TouchableOpacity
                        style={[styles.snoozeButton, isProcessing && styles.disabledButton]}
                        onPress={handleSnooze}
                        disabled={isProcessing}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.snoozeText}>
                            {isProcessing ? 'Processing...' : 'Snooze 5 min'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.completeButton, isProcessing && styles.disabledButton]}
                        onPress={handleComplete}
                        disabled={isProcessing}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.completeText}>
                            {isProcessing ? 'Processing...' : 'Mark Complete'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </SafeAreaProvider>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1A0000', // Very dark red tint
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    urgentBadge: {
        backgroundColor: '#FF3B30',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginBottom: 40,
    },
    urgentBadgeText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFFFFF',
        letterSpacing: 2,
    },
    iconContainer: {
        width: 160,
        height: 160,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 32,
    },
    glowRing: {
        position: 'absolute',
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: '#FF3B30',
    },
    iconCircle: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: '#2C0A0A',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FF3B30',
    },
    iconText: {
        fontSize: 60,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 16,
    },
    subtitle: {
        fontSize: 17,
        color: '#FF8A80',
        textAlign: 'center',
        lineHeight: 24,
    },
    actions: {
        paddingHorizontal: 24,
        paddingBottom: 24,
        gap: 12,
    },
    snoozeButton: {
        backgroundColor: '#2C2C2E',
        borderRadius: 14,
        padding: 18,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#3A3A3C',
    },
    snoozeText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    completeButton: {
        backgroundColor: '#FF3B30',
        borderRadius: 14,
        padding: 18,
        alignItems: 'center',
    },
    completeText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    disabledButton: {
        opacity: 0.5,
    },
});

export default StandaloneUrgentAlarmScreen;
