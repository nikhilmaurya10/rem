import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Platform,
    ScrollView,
    AppState,
    AppStateStatus,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PermissionService, PermissionStatus } from '../services/PermissionService';

interface PermissionsScreenProps {
    onAllPermissionsGranted: () => void;
}

interface PermissionItemProps {
    title: string;
    description: string;
    isGranted: boolean;
    onRequest: () => void;
    isOptional?: boolean;
    platform?: 'android' | 'ios' | 'both';
}

const PermissionItem: React.FC<PermissionItemProps> = ({
    title,
    description,
    isGranted,
    onRequest,
    isOptional = false,
    platform = 'both',
}) => {
    // Skip rendering if not applicable to current platform
    if (platform !== 'both' && Platform.OS !== platform) {
        return null;
    }

    return (
        <View style={styles.permissionItem}>
            <View style={styles.permissionInfo}>
                <View style={styles.titleRow}>
                    <Text style={styles.permissionTitle}>{title}</Text>
                    {isOptional && <Text style={styles.optionalBadge}>Optional</Text>}
                </View>
                <Text style={styles.permissionDescription}>{description}</Text>
            </View>
            <TouchableOpacity
                style={[
                    styles.permissionButton,
                    isGranted ? styles.grantedButton : styles.pendingButton,
                ]}
                onPress={onRequest}
                disabled={isGranted}
            >
                <Text style={[
                    styles.buttonText,
                    isGranted ? styles.grantedText : styles.pendingText,
                ]}>
                    {isGranted ? '✓ Granted' : 'Enable'}
                </Text>
            </TouchableOpacity>
        </View>
    );
};

const PermissionsScreen: React.FC<PermissionsScreenProps> = ({ onAllPermissionsGranted }) => {
    const [permissions, setPermissions] = useState<PermissionStatus>({
        notifications: false,
        exactAlarms: true, // Default to true (pre-Android 12 doesn't need this)
        batteryOptimization: true, // Optional, default to true
        overlay: true, // Default to true (will be checked)
    });
    const [isChecking, setIsChecking] = useState(true);

    const checkPermissions = useCallback(async () => {
        setIsChecking(true);
        const status = await PermissionService.checkAllPermissions();
        setPermissions(status);
        setIsChecking(false);
        // Don't auto-navigate - user must press Continue button
    }, []);

    // Check permissions on mount
    useEffect(() => {
        checkPermissions();
    }, [checkPermissions]);

    // Re-check when app comes to foreground (user might have granted in settings)
    useEffect(() => {
        const handleAppStateChange = (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active') {
                checkPermissions();
            }
        };

        const subscription = AppState.addEventListener('change', handleAppStateChange);
        return () => subscription?.remove();
    }, [checkPermissions]);

    const handleNotificationPermission = async () => {
        const granted = await PermissionService.requestNotificationPermission();
        if (granted) {
            checkPermissions();
        }
    };

    const handleExactAlarmPermission = async () => {
        await PermissionService.openExactAlarmSettings();
        // Will re-check when app comes back to foreground
    };

    const handleBatteryPermission = async () => {
        await PermissionService.openBatteryOptimizationSettings();
        // Will re-check when app comes back to foreground
    };

    const handleOverlayPermission = async () => {
        await PermissionService.openOverlaySettings();
        // Will re-check when app comes back to foreground
    };

    // All critical permissions must be granted (overlay is required for lock screen alarms)
    const allPermissionsGranted = Platform.OS === 'ios'
        ? permissions.notifications
        : permissions.notifications && permissions.exactAlarms && permissions.overlay && permissions.batteryOptimization;

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <Text style={styles.emoji}>🔔</Text>
                    <Text style={styles.title}>Enable Permissions</Text>
                    <Text style={styles.subtitle}>
                        Rem needs these permissions to deliver your reminders reliably,
                        even when your phone is locked or in Do Not Disturb mode.
                    </Text>
                </View>

                <View style={styles.permissionsList}>
                    <PermissionItem
                        title="Notifications"
                        description="Required to show reminder alerts and alarms"
                        isGranted={permissions.notifications}
                        onRequest={handleNotificationPermission}
                    />

                    <PermissionItem
                        title="Alarms & Reminders"
                        description="Required to trigger alarms at exact times"
                        isGranted={permissions.exactAlarms}
                        onRequest={handleExactAlarmPermission}
                        platform="android"
                    />

                    <PermissionItem
                        title="Display Over Other Apps"
                        description="Required to show alarms on lock screen"
                        isGranted={permissions.overlay}
                        onRequest={handleOverlayPermission}
                        platform="android"
                    />

                    <PermissionItem
                        title="Battery Optimization"
                        description="Prevents the system from delaying your alarms"
                        isGranted={permissions.batteryOptimization}
                        onRequest={handleBatteryPermission}
                        platform="android"
                    />
                </View>

                {!permissions.batteryOptimization && Platform.OS === 'android' && (
                    <View style={styles.warningBox}>
                        <Text style={styles.warningText}>
                            ⚠️ Battery optimization may delay your urgent reminders.
                            We recommend disabling it for the best experience.
                        </Text>
                    </View>
                )}
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[
                        styles.continueButton,
                        !allPermissionsGranted && styles.continueButtonDisabled,
                    ]}
                    onPress={onAllPermissionsGranted}
                    disabled={!allPermissionsGranted}
                >
                    <Text style={styles.continueButtonText}>
                        {allPermissionsGranted ? 'Continue' : 'Grant All Permissions Above'}
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    scrollContent: {
        padding: 24,
    },
    header: {
        alignItems: 'center',
        marginBottom: 32,
    },
    emoji: {
        fontSize: 64,
        marginBottom: 16,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginBottom: 12,
    },
    subtitle: {
        fontSize: 16,
        color: '#8E8E93',
        textAlign: 'center',
        lineHeight: 24,
    },
    permissionsList: {
        gap: 16,
    },
    permissionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1C1C1E',
        borderRadius: 12,
        padding: 16,
    },
    permissionInfo: {
        flex: 1,
        marginRight: 12,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    permissionTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
        marginBottom: 4,
    },
    optionalBadge: {
        fontSize: 12,
        color: '#8E8E93',
        backgroundColor: '#2C2C2E',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    permissionDescription: {
        fontSize: 14,
        color: '#8E8E93',
        lineHeight: 20,
    },
    permissionButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        minWidth: 90,
        alignItems: 'center',
    },
    pendingButton: {
        backgroundColor: '#007AFF',
    },
    grantedButton: {
        backgroundColor: '#2C2C2E',
    },
    buttonText: {
        fontSize: 15,
        fontWeight: '600',
    },
    pendingText: {
        color: '#FFFFFF',
    },
    grantedText: {
        color: '#32D74B',
    },
    warningBox: {
        backgroundColor: '#3A2E00',
        borderRadius: 12,
        padding: 16,
        marginTop: 24,
    },
    warningText: {
        fontSize: 14,
        color: '#FFD60A',
        lineHeight: 20,
    },
    footer: {
        padding: 24,
        paddingBottom: 32,
    },
    continueButton: {
        backgroundColor: '#007AFF',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    continueButtonDisabled: {
        backgroundColor: '#2C2C2E',
    },
    continueButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
});

export default PermissionsScreen;
