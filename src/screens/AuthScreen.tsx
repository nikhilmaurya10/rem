import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { signInWithEmail, signUpWithEmail, signOut, getCurrentUser, sendPasswordResetEmail, changePassword, signOutAllDevices } from '../services/firebase';

type AuthMode = 'signin' | 'signup' | 'profile' | 'forgot' | 'changePassword';

const getInitialMode = (): AuthMode => {
    const user = getCurrentUser();
    if (user?.email) return 'profile';
    return 'signin';
};

const AuthScreen = () => {
    const navigation = useNavigation();
    const canGoBack = useNavigationState(state => state.routes.length > 1);
    const [mode, setMode] = useState<AuthMode>(getInitialMode);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showSignOutModal, setShowSignOutModal] = useState(false);

    const currentUser = getCurrentUser();

    const resetForm = () => {
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setCurrentPassword('');
        setNewPassword('');
    };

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
            } else if (mode === 'signup') {
                await signUpWithEmail(email.trim(), password);
            } else if (mode === 'forgot') {
                await sendPasswordResetEmail(email.trim());
                Alert.alert('Email Sent', 'Check your inbox for password reset instructions', [
                    { text: 'OK', onPress: () => { resetForm(); setMode('signin'); } }
                ]);
            } else if (mode === 'changePassword') {
                await changePassword(currentPassword, newPassword);
                Alert.alert('Success', 'Your password has been changed', [
                    { text: 'OK', onPress: () => { resetForm(); setMode('profile'); } }
                ]);
            }
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    const performSignOut = async () => {
        setLoading(true);
        try {
            await signOut();
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const promptSignOutAllDevices = () => {
        Alert.prompt(
            'Sign Out All Devices',
            'Enter a new password to sign out all devices:',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Continue',
                    onPress: async (newPwd: string | undefined) => {
                        if (!newPwd || newPwd.length < 6) {
                            Alert.alert('Error', 'Password must be at least 6 characters');
                            return;
                        }
                        Alert.prompt(
                            'Confirm Current Password',
                            'Enter your current password:',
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

    // Get content based on mode
    const getContent = () => {
        switch (mode) {
            case 'signin':
                return { title: 'Welcome Back', subtitle: 'Sign in to access your reminders', button: 'Sign In' };
            case 'signup':
                return { title: 'Create Account', subtitle: 'Get started with Rem', button: 'Create Account' };
            case 'forgot':
                return { title: 'Reset Password', subtitle: 'Enter your email to receive reset instructions', button: 'Send Reset Email' };
            case 'changePassword':
                return { title: 'Change Password', subtitle: 'Enter your current and new password', button: 'Update Password' };
            default:
                return { title: 'Sign In', subtitle: '', button: 'Sign In' };
        }
    };

    // Profile View
    if (mode === 'profile' && currentUser?.email) {
        return (
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                >
                    {canGoBack && (
                        <View style={styles.header}>
                            <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Text style={styles.closeButton}>✕</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    <View style={styles.profileHeader}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                                {currentUser.email.charAt(0).toUpperCase()}
                            </Text>
                        </View>
                        <Text style={styles.profileEmail}>{currentUser.email}</Text>
                        <Text style={styles.profileSubtitle}>✓ Your reminders are synced</Text>
                    </View>

                    <View style={styles.card}>
                        <View style={styles.cardRow}>
                            <Text style={styles.cardLabel}>Account Type</Text>
                            <Text style={styles.cardValue}>Email</Text>
                        </View>
                        <View style={styles.cardDivider} />
                        <View style={styles.cardRow}>
                            <Text style={styles.cardLabel}>User ID</Text>
                            <Text style={styles.cardValueSmall}>{currentUser.uid.slice(0, 12)}...</Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.optionButton} onPress={() => setMode('changePassword')}>
                        <Text style={styles.optionButtonText}>Change Password</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.signOutButton}
                        onPress={() => setShowSignOutModal(true)}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FF3B30" />
                        ) : (
                            <Text style={styles.signOutText}>Sign Out</Text>
                        )}
                    </TouchableOpacity>
                </ScrollView>

                {/* Sign Out Modal */}
                <Modal
                    visible={showSignOutModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowSignOutModal(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContainer}>
                            <Text style={styles.modalTitle}>Sign Out</Text>
                            <Text style={styles.modalMessage}>Choose how you want to sign out</Text>

                            <TouchableOpacity
                                style={styles.modalOption}
                                onPress={() => { setShowSignOutModal(false); performSignOut(); }}
                            >
                                <Text style={styles.modalOptionText}>Sign Out</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.modalOption}
                                onPress={() => { setShowSignOutModal(false); promptSignOutAllDevices(); }}
                            >
                                <Text style={styles.modalOptionDestructive}>Sign Out All Devices</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalOption, styles.modalCancel]}
                                onPress={() => setShowSignOutModal(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
            </SafeAreaView>
        );
    }

    const content = getContent();
    const showBackButton = mode === 'forgot' || mode === 'changePassword';

    // Auth Forms (signin, signup, forgot, changePassword)
    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.keyboardView}
            >
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        {showBackButton ? (
                            <TouchableOpacity onPress={() => setMode('signin')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Text style={styles.backButton}>← Back</Text>
                            </TouchableOpacity>
                        ) : canGoBack ? (
                            <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Text style={styles.closeButton}>✕</Text>
                            </TouchableOpacity>
                        ) : null}
                    </View>

                    {/* Title */}
                    <View style={styles.titleSection}>
                        <Text style={styles.title}>{content.title}</Text>
                        <Text style={styles.subtitle}>{content.subtitle}</Text>
                    </View>

                    {/* Form */}
                    <View style={styles.form}>
                        {/* Email field - for signin, signup, forgot */}
                        {(mode === 'signin' || mode === 'signup' || mode === 'forgot') && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>EMAIL</Text>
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
                        )}

                        {/* Password field - for signin, signup */}
                        {(mode === 'signin' || mode === 'signup') && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>PASSWORD</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="••••••••"
                                    placeholderTextColor="#6C6C70"
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry
                                />
                            </View>
                        )}

                        {/* Current password - for changePassword */}
                        {mode === 'changePassword' && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>CURRENT PASSWORD</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="••••••••"
                                    placeholderTextColor="#6C6C70"
                                    value={currentPassword}
                                    onChangeText={setCurrentPassword}
                                    secureTextEntry
                                />
                            </View>
                        )}

                        {/* New password - for changePassword */}
                        {mode === 'changePassword' && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>NEW PASSWORD</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="••••••••"
                                    placeholderTextColor="#6C6C70"
                                    value={newPassword}
                                    onChangeText={setNewPassword}
                                    secureTextEntry
                                />
                            </View>
                        )}

                        {/* Confirm password - for signup, changePassword */}
                        {(mode === 'signup' || mode === 'changePassword') && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>CONFIRM PASSWORD</Text>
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

                        {/* Forgot password link */}
                        {mode === 'signin' && (
                            <TouchableOpacity onPress={() => setMode('forgot')} style={styles.forgotLink}>
                                <Text style={styles.forgotText}>Forgot Password?</Text>
                            </TouchableOpacity>
                        )}

                        {/* Submit button */}
                        <TouchableOpacity
                            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.submitButtonText}>{content.button}</Text>
                            )}
                        </TouchableOpacity>

                        {/* Toggle between signin/signup */}
                        {mode === 'signin' && (
                            <TouchableOpacity onPress={() => { resetForm(); setMode('signup'); }} style={styles.toggleButton}>
                                <Text style={styles.toggleText}>
                                    Don't have an account? <Text style={styles.toggleLink}>Create one</Text>
                                </Text>
                            </TouchableOpacity>
                        )}
                        {mode === 'signup' && (
                            <TouchableOpacity onPress={() => { resetForm(); setMode('signin'); }} style={styles.toggleButton}>
                                <Text style={styles.toggleText}>
                                    Already have an account? <Text style={styles.toggleLink}>Sign in</Text>
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </ScrollView>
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
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    header: {
        height: 44,
        justifyContent: 'center',
        marginBottom: 8,
    },
    closeButton: {
        fontSize: 22,
        color: '#8E8E93',
    },
    backButton: {
        fontSize: 17,
        color: '#0A84FF',
    },
    titleSection: {
        marginBottom: 32,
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
        lineHeight: 22,
    },
    form: {
        flex: 1,
    },
    inputGroup: {
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#8E8E93',
        marginBottom: 8,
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
    forgotLink: {
        alignSelf: 'flex-end',
        marginTop: -8,
        marginBottom: 20,
    },
    forgotText: {
        fontSize: 15,
        color: '#0A84FF',
    },
    submitButton: {
        backgroundColor: '#0A84FF',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    toggleButton: {
        marginTop: 24,
        alignItems: 'center',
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
    profileHeader: {
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 32,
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
    },
    card: {
        backgroundColor: '#1C1C1E',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    cardRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
    },
    cardLabel: {
        fontSize: 15,
        color: '#8E8E93',
    },
    cardValue: {
        fontSize: 15,
        color: '#FFFFFF',
        fontWeight: '500',
    },
    cardValueSmall: {
        fontSize: 13,
        color: '#8E8E93',
    },
    cardDivider: {
        height: 0.5,
        backgroundColor: '#3A3A3C',
        marginVertical: 8,
    },
    optionButton: {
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
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#1C1C1E',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingTop: 24,
        paddingBottom: 40,
        paddingHorizontal: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 8,
    },
    modalMessage: {
        fontSize: 15,
        color: '#8E8E93',
        textAlign: 'center',
        marginBottom: 24,
    },
    modalOption: {
        backgroundColor: '#2C2C2E',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginBottom: 10,
    },
    modalOptionText: {
        fontSize: 17,
        fontWeight: '500',
        color: '#0A84FF',
    },
    modalOptionDestructive: {
        fontSize: 17,
        fontWeight: '500',
        color: '#FF3B30',
    },
    modalCancel: {
        backgroundColor: '#3A3A3C',
        marginTop: 8,
    },
    modalCancelText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
});

export default AuthScreen;
