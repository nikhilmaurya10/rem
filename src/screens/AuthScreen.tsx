import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ActivityIndicator, ActionSheetIOS, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { signInWithEmail, signUpWithEmail, signOut, getCurrentUser, sendPasswordResetEmail, changePassword, signOutAllDevices } from '../services/firebase';

type AuthMode = 'signin' | 'signup' | 'profile' | 'forgot' | 'changePassword';

const getInitialMode = (): AuthMode => {
    const user = getCurrentUser();
    if (user?.email) return 'profile';
    return 'signin';
};

const AuthScreen = () => {
    const navigation = useNavigation();
    const [mode, setMode] = useState<AuthMode>(getInitialMode);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const currentUser = getCurrentUser();

    const validate = () => {
        if (mode === 'forgot') {
            if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
                Alert.alert('Invalid Email', 'Please enter a valid email address');
                return false;
            }
            return true;
        }

        if (mode === 'changePassword') {
            if (!currentPassword || currentPassword.length < 6) {
                Alert.alert('Error', 'Please enter your current password');
                return false;
            }
            if (!newPassword || newPassword.length < 6) {
                Alert.alert('Error', 'New password must be at least 6 characters');
                return false;
            }
            if (newPassword !== confirmPassword) {
                Alert.alert('Error', 'New passwords do not match');
                return false;
            }
            return true;
        }

        if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
            Alert.alert('Invalid Email', 'Please enter a valid email address');
            return false;
        }
        if (!password || password.length < 6) {
            Alert.alert('Password Required', 'Password must be at least 6 characters');
            return false;
        }
        if (mode === 'signup' && password !== confirmPassword) {
            Alert.alert('Password Mismatch', 'Passwords do not match');
            return false;
        }
        return true;
    };

    const handleSubmit = async () => {
        if (!validate()) return;

        setLoading(true);
        try {
            if (mode === 'signin') {
                await signInWithEmail(email.trim(), password);
                navigation.goBack();
            } else if (mode === 'signup') {
                await signUpWithEmail(email.trim(), password);
                navigation.goBack();
            } else if (mode === 'forgot') {
                await sendPasswordResetEmail(email.trim());
                Alert.alert('Email Sent', 'Check your inbox for password reset instructions', [
                    { text: 'OK', onPress: () => setMode('signin') }
                ]);
            } else if (mode === 'changePassword') {
                await changePassword(currentPassword, newPassword);
                Alert.alert('Success', 'Your password has been changed', [
                    { text: 'OK', onPress: () => setMode('profile') }
                ]);
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
            }
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    const handleSignOut = () => {
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['Cancel', 'Sign Out', 'Sign Out All Devices'],
                    destructiveButtonIndex: 2,
                    cancelButtonIndex: 0,
                    title: 'Sign Out',
                    message: 'Choose how you want to sign out',
                },
                async (buttonIndex) => {
                    if (buttonIndex === 1) {
                        await performSignOut();
                    } else if (buttonIndex === 2) {
                        promptSignOutAllDevices();
                    }
                }
            );
        } else {
            Alert.alert(
                'Sign Out',
                'Choose how you want to sign out',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Sign Out', onPress: performSignOut },
                    { text: 'Sign Out All Devices', style: 'destructive', onPress: promptSignOutAllDevices },
                ]
            );
        }
    };

    const performSignOut = async () => {
        setLoading(true);
        try {
            await signOut();
            navigation.goBack();
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const promptSignOutAllDevices = () => {
        Alert.prompt(
            'Sign Out All Devices',
            'This will change your password and sign out all devices. Enter a new password:',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Continue',
                    onPress: async (newPwd: string | undefined) => {
                        if (!newPwd || newPwd.length < 6) {
                            Alert.alert('Error', 'Password must be at least 6 characters');
                            return;
                        }
                        // Ask for current password
                        Alert.prompt(
                            'Confirm Current Password',
                            'Enter your current password to continue:',
                            [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                    text: 'Sign Out All',
                                    style: 'destructive',
                                    onPress: async (currentPwd: string | undefined) => {
                                        if (!currentPwd) return;
                                        setLoading(true);
                                        try {
                                            await signOutAllDevices(currentPwd, newPwd);
                                            navigation.goBack();
                                        } catch (error: any) {
                                            Alert.alert('Error', error.message);
                                        } finally {
                                            setLoading(false);
                                        }
                                    }
                                }
                            ],
                            'secure-text'
                        );
                    }
                }
            ],
            'secure-text'
        );
    };

    // Profile View
    if (mode === 'profile' && currentUser?.email) {
        return (
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Text style={styles.closeButton}>✕</Text>
                    </TouchableOpacity>
                </View>

                <ScrollView style={styles.profileScroll} contentContainerStyle={styles.profileContainer}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {currentUser.email.charAt(0).toUpperCase()}
                        </Text>
                    </View>

                    <Text style={styles.profileEmail}>{currentUser.email}</Text>
                    <Text style={styles.profileSubtitle}>✓ Your reminders are synced</Text>

                    <View style={styles.infoCard}>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Account Type</Text>
                            <Text style={styles.infoValue}>Email</Text>
                        </View>
                        <View style={styles.separator} />
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>User ID</Text>
                            <Text style={styles.infoValueSmall} numberOfLines={1}>
                                {currentUser.uid.slice(0, 12)}...
                            </Text>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={styles.optionButton}
                        onPress={() => setMode('changePassword')}
                    >
                        <Text style={styles.optionButtonText}>Change Password</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.signOutButton}
                        onPress={handleSignOut}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FF3B30" />
                        ) : (
                            <Text style={styles.signOutText}>Sign Out</Text>
                        )}
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>
        );
    }

    // Change Password View
    if (mode === 'changePassword') {
        return (
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => setMode('profile')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Text style={styles.backButton}>← Back</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.titleContainer}>
                        <Text style={styles.title}>Change Password</Text>
                        <Text style={styles.subtitle}>Enter your current and new password</Text>
                    </View>

                    <View style={styles.form}>
                        <View style={styles.inputContainer}>
                            <Text style={styles.inputLabel}>Current Password</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="••••••••"
                                placeholderTextColor="#6C6C70"
                                value={currentPassword}
                                onChangeText={setCurrentPassword}
                                secureTextEntry
                            />
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.inputLabel}>New Password</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="••••••••"
                                placeholderTextColor="#6C6C70"
                                value={newPassword}
                                onChangeText={setNewPassword}
                                secureTextEntry
                            />
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.inputLabel}>Confirm New Password</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="••••••••"
                                placeholderTextColor="#6C6C70"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.submitButtonText}>Change Password</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        );
    }

    // Forgot Password View
    if (mode === 'forgot') {
        return (
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => setMode('signin')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Text style={styles.backButton}>← Back</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.titleContainer}>
                        <Text style={styles.title}>Reset Password</Text>
                        <Text style={styles.subtitle}>Enter your email to receive reset instructions</Text>
                    </View>

                    <View style={styles.form}>
                        <View style={styles.inputContainer}>
                            <Text style={styles.inputLabel}>Email</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="your@email.com"
                                placeholderTextColor="#6C6C70"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.submitButtonText}>Send Reset Email</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        );
    }

    // Sign In / Sign Up Views
    const getModeText = () => {
        switch (mode) {
            case 'signin': return { title: 'Welcome to Rem', subtitle: 'Sign in to access your reminders', button: 'Sign In' };
            case 'signup': return { title: 'Create Account', subtitle: 'Get started with Rem', button: 'Create Account' };
            default: return { title: 'Sign In', subtitle: '', button: 'Sign In' };
        }
    };

    const modeText = getModeText();

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Text style={styles.closeButton}>✕</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.titleContainer}>
                    <Text style={styles.title}>{modeText.title}</Text>
                    <Text style={styles.subtitle}>{modeText.subtitle}</Text>
                </View>

                <View style={styles.form}>
                    <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>Email</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="your@email.com"
                            placeholderTextColor="#6C6C70"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>

                    <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>Password</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="••••••••"
                            placeholderTextColor="#6C6C70"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                        />
                    </View>

                    {mode === 'signup' && (
                        <View style={styles.inputContainer}>
                            <Text style={styles.inputLabel}>Confirm Password</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="••••••••"
                                placeholderTextColor="#6C6C70"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry
                            />
                        </View>
                    )}

                    {mode === 'signin' && (
                        <TouchableOpacity onPress={() => setMode('forgot')} style={styles.forgotButton}>
                            <Text style={styles.forgotText}>Forgot Password?</Text>
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                        onPress={handleSubmit}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.submitButtonText}>{modeText.button}</Text>
                        )}
                    </TouchableOpacity>
                </View>

                <View style={styles.toggleContainer}>
                    {mode === 'signin' && (
                        <TouchableOpacity onPress={() => setMode('signup')}>
                            <Text style={styles.toggleText}>
                                Don't have an account? <Text style={styles.toggleLink}>Create one</Text>
                            </Text>
                        </TouchableOpacity>
                    )}
                    {mode === 'signup' && (
                        <TouchableOpacity onPress={() => setMode('signin')}>
                            <Text style={styles.toggleText}>
                                Already have an account? <Text style={styles.toggleLink}>Sign in</Text>
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    keyboardView: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    closeButton: {
        fontSize: 22,
        color: '#8E8E93',
        padding: 8,
    },
    backButton: {
        fontSize: 17,
        color: '#0A84FF',
        padding: 8,
    },
    titleContainer: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 32,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 17,
        color: '#8E8E93',
    },
    form: {
        paddingHorizontal: 24,
    },
    inputContainer: {
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#8E8E93',
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    input: {
        backgroundColor: '#1C1C1E',
        borderRadius: 12,
        padding: 16,
        fontSize: 17,
        color: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#2C2C2E',
    },
    forgotButton: {
        alignSelf: 'flex-end',
        marginBottom: 12,
        marginTop: -8,
    },
    forgotText: {
        fontSize: 14,
        color: '#0A84FF',
    },
    submitButton: {
        backgroundColor: '#0A84FF',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginTop: 12,
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    toggleContainer: {
        flex: 1,
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 32,
        paddingHorizontal: 24,
    },
    toggleText: {
        fontSize: 15,
        color: '#8E8E93',
    },
    toggleLink: {
        color: '#0A84FF',
        fontWeight: '500',
    },
    // Profile styles
    profileScroll: {
        flex: 1,
    },
    profileContainer: {
        alignItems: 'center',
        paddingTop: 20,
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#0A84FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    avatarText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    profileEmail: {
        fontSize: 20,
        fontWeight: '600',
        color: '#FFFFFF',
        marginBottom: 4,
    },
    profileSubtitle: {
        fontSize: 15,
        color: '#34C759',
        marginBottom: 32,
    },
    infoCard: {
        width: '100%',
        backgroundColor: '#1C1C1E',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
    },
    infoLabel: {
        fontSize: 15,
        color: '#8E8E93',
    },
    infoValue: {
        fontSize: 15,
        color: '#FFFFFF',
        fontWeight: '500',
    },
    infoValueSmall: {
        fontSize: 13,
        color: '#8E8E93',
        maxWidth: 150,
    },
    separator: {
        height: 0.5,
        backgroundColor: '#3A3A3C',
        marginVertical: 8,
    },
    optionButton: {
        width: '100%',
        backgroundColor: '#1C1C1E',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginBottom: 12,
    },
    optionButtonText: {
        fontSize: 17,
        fontWeight: '500',
        color: '#0A84FF',
    },
    signOutButton: {
        width: '100%',
        backgroundColor: '#1C1C1E',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
    },
    signOutText: {
        fontSize: 17,
        fontWeight: '500',
        color: '#FF3B30',
    },
});

export default AuthScreen;
