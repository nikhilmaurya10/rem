import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';
import HomeScreen from '../screens/HomeScreen';
import AddReminderScreen from '../screens/AddReminderScreen';
import AuthScreen from '../screens/AuthScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import UrgentAlarmScreen from '../screens/UrgentAlarmScreen';
import PermissionsScreen from '../screens/PermissionsScreen';
import { useReminders } from '../context/ReminderContext';
import { StorageService } from '../services/storage';
import { PermissionService } from '../services/PermissionService';
import { ActivityIndicator, View, StyleSheet } from 'react-native';

export type RootStackParamList = {
    Permissions: undefined;
    Home: undefined;
    AddReminder: undefined;
    Auth: undefined;
    Onboarding: undefined;
    UrgentAlarm: { reminderId: string; reminderTitle: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

interface AppNavigatorProps {
    initialAlarmProps?: {
        reminderId: string;
        reminderTitle: string;
    };
}

export default function AppNavigator({ initialAlarmProps }: AppNavigatorProps) {
    const { user } = useReminders();
    const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);
    const [hasAllPermissions, setHasAllPermissions] = useState<boolean | null>(null);
    const previousUserRef = useRef(user);
    const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);
    const [isReady, setIsReady] = useState(false);
    const [hasHandledInitialAlarm, setHasHandledInitialAlarm] = useState(false);

    // Check onboarding and permission status on mount
    useEffect(() => {
        const init = async () => {
            const [seen, permissions] = await Promise.all([
                StorageService.hasSeenOnboarding(),
                PermissionService.hasAllCriticalPermissions(),
            ]);
            setHasSeenOnboarding(seen);
            setHasAllPermissions(permissions);
            setIsReady(true);
        };
        init();
    }, []);

    // Handler for when all permissions are granted
    const handlePermissionsGranted = useCallback(() => {
        setHasAllPermissions(true);
        if (navigationRef.current) {
            // After permissions, go to Auth (onboarding already seen)
            navigationRef.current.reset({
                index: 0,
                routes: [{ name: user ? 'Home' : 'Auth' }],
            });
        }
    }, [user]);

    // Handle initial alarm props from native activity
    useEffect(() => {
        if (initialAlarmProps && isReady && navigationRef.current && !hasHandledInitialAlarm) {
            console.log('[AppNavigator] Launching from native alarm activity, navigating to UrgentAlarm');
            setHasHandledInitialAlarm(true);
            // Small delay to ensure navigation is ready
            setTimeout(() => {
                navigationRef.current?.navigate('UrgentAlarm', {
                    reminderId: initialAlarmProps.reminderId,
                    reminderTitle: initialAlarmProps.reminderTitle,
                });
            }, 100);
        }
    }, [initialAlarmProps, isReady, hasHandledInitialAlarm]);

    // Navigate when auth state changes
    useEffect(() => {
        if (!isReady || !navigationRef.current) return;

        const wasLoggedIn = previousUserRef.current !== null;
        const isLoggedIn = user !== null;

        if (!wasLoggedIn && isLoggedIn) {
            // User just signed in - go to Home
            navigationRef.current.reset({
                index: 0,
                routes: [{ name: 'Home' }],
            });
        } else if (wasLoggedIn && !isLoggedIn) {
            // User just signed out - go to Auth
            navigationRef.current.reset({
                index: 0,
                routes: [{ name: 'Auth' }],
            });
        }

        previousUserRef.current = user;
    }, [user, isReady]);

    // Listen for urgent alarm notifications to show full-screen alarm
    useEffect(() => {
        const subscription = Notifications.addNotificationReceivedListener(async (notification) => {
            const data = notification.request.content.data as {
                isUrgentAlarm?: boolean;
                reminderId?: string;
            };

            // If this is an urgent alarm follow-up
            if (data?.isUrgentAlarm && data?.reminderId && user) {
                const title = notification.request.content.title?.replace('🚨 URGENT: ', '') || 'Urgent Reminder';

                // Try native alarm first (Android), fallback to navigation (iOS or failure)
                const { UrgentAlarm } = await import('../services/urgentAlarm');
                const nativeShown = await UrgentAlarm.showNativeAlarm(data.reminderId, title);

                if (!nativeShown && navigationRef.current) {
                    // Fallback to in-app navigation for iOS
                    navigationRef.current.navigate('UrgentAlarm', {
                        reminderId: data.reminderId,
                        reminderTitle: title,
                    });
                }
            }
        });

        return () => subscription.remove();
    }, [user]);

    // Handle onboarding completion - go to Permissions next
    const handleOnboardingFinish = async () => {
        await StorageService.setHasSeenOnboarding(true);
        setHasSeenOnboarding(true);
        if (navigationRef.current) {
            // After onboarding, go to Permissions screen
            navigationRef.current.reset({
                index: 0,
                routes: [{ name: 'Permissions' }],
            });
        }
    };

    // Show loading while checking onboarding and permissions
    if (!isReady || hasSeenOnboarding === null || hasAllPermissions === null) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0A84FF" />
            </View>
        );
    }

    // Determine initial route: Onboarding → Permissions → Auth → Home
    const getInitialRoute = (): keyof RootStackParamList => {
        if (!hasSeenOnboarding) return 'Onboarding';  // First: Education
        if (!hasAllPermissions) return 'Permissions'; // Second: Permissions
        if (!user) return 'Auth';                     // Third: Login/Signup
        return 'Home';                                // Finally: App
    };

    return (
        <NavigationContainer ref={navigationRef}>
            <Stack.Navigator
                initialRouteName={getInitialRoute()}
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: '#000000' },
                }}
            >
                {/* Permissions */}
                <Stack.Screen name="Permissions">
                    {() => <PermissionsScreen onAllPermissionsGranted={handlePermissionsGranted} />}
                </Stack.Screen>

                {/* Onboarding */}
                <Stack.Screen name="Onboarding">
                    {() => <OnboardingScreen onFinish={handleOnboardingFinish} />}
                </Stack.Screen>

                {/* Auth screen */}
                <Stack.Screen
                    name="Auth"
                    component={AuthScreen}
                    options={{ gestureEnabled: false }}
                />

                {/* Main screens */}
                <Stack.Screen name="Home" component={HomeScreen} />
                <Stack.Screen
                    name="AddReminder"
                    component={AddReminderScreen}
                    options={{ presentation: 'modal' }}
                />
                <Stack.Screen
                    name="UrgentAlarm"
                    component={UrgentAlarmScreen}
                    options={{
                        presentation: 'fullScreenModal',
                        gestureEnabled: false,
                        animation: 'fade',
                    }}
                />
            </Stack.Navigator>
        </NavigationContainer>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000000',
    },
});
