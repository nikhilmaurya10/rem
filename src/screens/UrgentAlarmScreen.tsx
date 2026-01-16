import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Vibration, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useReminders } from '../context/ReminderContext';
import { NotificationService } from '../services/notificationService';

type UrgentAlarmRouteProp = RouteProp<RootStackParamList, 'UrgentAlarm'>;

const UrgentAlarmScreen = () => {
    const navigation = useNavigation();
    const route = useRoute<UrgentAlarmRouteProp>();
    const { reminderId, reminderTitle } = route.params || {};
    const { snoozeReminder, toggleComplete } = useReminders();

    const pulseAnim = useRef(new Animated.Value(1)).current;
    const glowAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Start pulsing animation (use JS driver to avoid conflict with glow)
        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.15,
                    duration: 500,
                    useNativeDriver: false, // Must be false to avoid conflict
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
    }, []);

    const handleSnooze = async () => {
        if (reminderId) {
            // Dismiss urgent alarm notification
            await NotificationService.dismissAllForReminder(reminderId);
            // Snooze for 5 minutes
            await snoozeReminder(reminderId, 5);
        }
        navigation.goBack();
    };

    const handleComplete = async () => {
        if (reminderId) {
            await toggleComplete(reminderId, true);
        }
        navigation.goBack();
    };

    const glowOpacity = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.3, 0.8],
    });

    return (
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
                    {reminderTitle || 'Urgent Reminder'}
                </Text>

                <Text style={styles.subtitle}>
                    This reminder requires your immediate attention
                </Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.actions}>
                <TouchableOpacity style={styles.snoozeButton} onPress={handleSnooze}>
                    <Text style={styles.snoozeText}>Snooze 5 min</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.completeButton} onPress={handleComplete}>
                    <Text style={styles.completeText}>Mark Complete</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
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
});

export default UrgentAlarmScreen;
