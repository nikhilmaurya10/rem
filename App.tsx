import 'react-native-gesture-handler';
import React from 'react';
import { ReminderProvider } from './src/context/ReminderContext';
import AppNavigator from './src/navigation/AppNavigator';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';

// Props passed from native activities like UrgentAlarmActivity
interface AppProps {
  isUrgentAlarm?: boolean;
  reminderId?: string;
  reminderTitle?: string;
}

export default function App(props: AppProps) {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <ReminderProvider>
          <AppNavigator initialAlarmProps={props.isUrgentAlarm ? {
            reminderId: props.reminderId || '',
            reminderTitle: props.reminderTitle || 'Urgent Reminder',
          } : undefined} />
          <StatusBar style="auto" />
        </ReminderProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
