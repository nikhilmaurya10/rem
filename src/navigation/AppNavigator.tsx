import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import AddReminderScreen from '../screens/AddReminderScreen';
import AuthScreen from '../screens/AuthScreen';
import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import { useReminders } from '../context/ReminderContext';
import { StorageService } from '../services/storage';

export type RootStackParamList = {
    Home: undefined;
    AddReminder: undefined;
    Auth: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

type AppState = 'splash' | 'onboarding' | 'auth' | 'main';

export default function AppNavigator() {
    const { user } = useReminders();
    const [appState, setAppState] = useState<AppState>('splash');
    const [checkingOnboarding, setCheckingOnboarding] = useState(true);
    const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

    // Check onboarding status on mount
    useEffect(() => {
        const checkOnboarding = async () => {
            const seen = await StorageService.hasSeenOnboarding();
            setHasSeenOnboarding(seen);
            setCheckingOnboarding(false);
        };
        checkOnboarding();
    }, []);

    // Handle splash completion
    const handleSplashFinish = () => {
        if (user) {
            setAppState('main');
        } else if (hasSeenOnboarding) {
            setAppState('auth');
        } else {
            setAppState('onboarding');
        }
    };

    // Handle onboarding completion
    const handleOnboardingFinish = () => {
        setAppState('auth');
    };

    // Show splash during initial load
    if (appState === 'splash' || checkingOnboarding) {
        return <SplashScreen onFinish={handleSplashFinish} />;
    }

    // Show onboarding (only once)
    if (appState === 'onboarding' && !hasSeenOnboarding) {
        return <OnboardingScreen onFinish={handleOnboardingFinish} />;
    }

    // Show auth if not authenticated
    if (!user) {
        return (
            <NavigationContainer>
                <Stack.Navigator
                    screenOptions={{
                        headerShown: false,
                        contentStyle: { backgroundColor: '#000000' },
                    }}
                >
                    <Stack.Screen name="Auth" component={AuthScreen} />
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    // Main app (authenticated)
    return (
        <NavigationContainer>
            <Stack.Navigator
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: '#000000' },
                }}
            >
                <Stack.Screen name="Home" component={HomeScreen} />
                <Stack.Screen name="AddReminder" component={AddReminderScreen} options={{ presentation: 'modal' }} />
                <Stack.Screen name="Auth" component={AuthScreen} options={{ presentation: 'modal' }} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
