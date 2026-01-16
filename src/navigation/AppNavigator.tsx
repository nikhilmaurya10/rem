import React, { useState, useEffect, useRef } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import AddReminderScreen from '../screens/AddReminderScreen';
import AuthScreen from '../screens/AuthScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import { useReminders } from '../context/ReminderContext';
import { StorageService } from '../services/storage';
import { ActivityIndicator, View, StyleSheet } from 'react-native';

export type RootStackParamList = {
    Home: undefined;
    AddReminder: undefined;
    Auth: undefined;
    Onboarding: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
    const { user } = useReminders();
    const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);
    const previousUserRef = useRef(user);
    const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);
    const [isReady, setIsReady] = useState(false);

    // Check onboarding status on mount
    useEffect(() => {
        const init = async () => {
            const seen = await StorageService.hasSeenOnboarding();
            setHasSeenOnboarding(seen);
            setIsReady(true);
        };
        init();
    }, []);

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

    // Handle onboarding completion
    const handleOnboardingFinish = async () => {
        await StorageService.setHasSeenOnboarding(true);
        setHasSeenOnboarding(true);
        if (navigationRef.current) {
            navigationRef.current.reset({
                index: 0,
                routes: [{ name: 'Auth' }],
            });
        }
    };

    // Show loading while checking onboarding
    if (!isReady || hasSeenOnboarding === null) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0A84FF" />
            </View>
        );
    }

    // Determine initial route
    const getInitialRoute = (): keyof RootStackParamList => {
        if (!hasSeenOnboarding) return 'Onboarding';
        if (!user) return 'Auth';
        return 'Home';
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
