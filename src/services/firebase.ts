import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

export const collections = {
    reminders: (userId: string) => firestore().collection('users').doc(userId).collection('reminders'),
};

// Email Sign In
export const signInWithEmail = async (email: string, password: string) => {
    try {
        const userCredential = await auth().signInWithEmailAndPassword(email, password);
        return userCredential.user;
    } catch (error: any) {
        console.error('Error signing in with email:', error);
        if (error.code === 'auth/user-not-found') {
            throw new Error('No account found with this email');
        } else if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            throw new Error('Incorrect password');
        } else if (error.code === 'auth/invalid-email') {
            throw new Error('Invalid email address');
        } else if (error.code === 'auth/too-many-requests') {
            throw new Error('Too many attempts. Please try again later');
        }
        throw new Error(error.message || 'Sign in failed');
    }
};

// Email Sign Up
export const signUpWithEmail = async (email: string, password: string) => {
    try {
        const userCredential = await auth().createUserWithEmailAndPassword(email, password);
        return userCredential.user;
    } catch (error: any) {
        console.error('Error signing up with email:', error);
        if (error.code === 'auth/email-already-in-use') {
            throw new Error('An account already exists with this email');
        } else if (error.code === 'auth/invalid-email') {
            throw new Error('Invalid email address');
        } else if (error.code === 'auth/weak-password') {
            throw new Error('Password should be at least 6 characters');
        }
        throw new Error(error.message || 'Sign up failed');
    }
};

// Sign Out
export const signOut = async () => {
    try {
        await auth().signOut();
    } catch (error) {
        console.error('Error signing out:', error);
        throw error;
    }
};

// Send Password Reset Email
export const sendPasswordResetEmail = async (email: string) => {
    try {
        await auth().sendPasswordResetEmail(email);
    } catch (error: any) {
        console.error('Error sending password reset email:', error);
        if (error.code === 'auth/user-not-found') {
            throw new Error('No account found with this email');
        } else if (error.code === 'auth/invalid-email') {
            throw new Error('Invalid email address');
        }
        throw new Error(error.message || 'Failed to send reset email');
    }
};

// Change Password (requires re-authentication)
export const changePassword = async (currentPassword: string, newPassword: string) => {
    try {
        const user = auth().currentUser;
        if (!user || !user.email) {
            throw new Error('No user signed in');
        }

        // Re-authenticate first
        const credential = auth.EmailAuthProvider.credential(user.email, currentPassword);
        await user.reauthenticateWithCredential(credential);

        // Update password
        await user.updatePassword(newPassword);
    } catch (error: any) {
        console.error('Error changing password:', error);
        if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            throw new Error('Current password is incorrect');
        } else if (error.code === 'auth/weak-password') {
            throw new Error('New password should be at least 6 characters');
        }
        throw new Error(error.message || 'Failed to change password');
    }
};

// Sign Out All Devices (by changing password, invalidates all sessions)
export const signOutAllDevices = async (currentPassword: string, newPassword: string) => {
    try {
        // Changing password invalidates all refresh tokens
        await changePassword(currentPassword, newPassword);
        // Then sign out current device
        await signOut();
    } catch (error) {
        throw error;
    }
};

export const getCurrentUser = () => auth().currentUser;

export const observeAuthState = (callback: (user: FirebaseAuthTypes.User | null) => void) => {
    return auth().onAuthStateChanged(callback);
};

// Check if user is authenticated
export const isAuthenticated = () => {
    return auth().currentUser !== null;
};
