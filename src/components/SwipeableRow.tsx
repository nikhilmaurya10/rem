import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { RectButton } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';

interface Props {
    children: React.ReactNode;
    onSwipeRight: () => void; // Complete
    onSwipeLeft?: () => void; // Delete
    isCompleted?: boolean; // To change action label
}

const SwipeableRow: React.FC<Props> = ({ children, onSwipeRight, onSwipeLeft, isCompleted }) => {
    const renderLeftActions = (progress: any, dragX: any) => {
        // Don't show Complete action for already completed items
        if (isCompleted) return null;

        const trans = dragX.interpolate({
            inputRange: [0, 50, 100, 101],
            outputRange: [-20, 0, 0, 1],
        });
        return (
            <RectButton style={styles.leftAction} onPress={onSwipeRight}>
                <Animated.Text style={[styles.actionText, { transform: [{ translateX: trans }] }]}>
                    Complete
                </Animated.Text>
            </RectButton>
        );
    };

    const renderRightActions = (progress: any, dragX: any) => {
        const trans = dragX.interpolate({
            inputRange: [-100, 0],
            outputRange: [1, 0],
        });
        return (
            <RectButton style={styles.rightAction} onPress={onSwipeLeft}>
                <Animated.Text style={[styles.actionText, { transform: [{ translateX: trans }] }]}>
                    Delete
                </Animated.Text>
            </RectButton>
        );
    };

    return (
        <Swipeable
            renderLeftActions={renderLeftActions}
            renderRightActions={onSwipeLeft ? renderRightActions : undefined}
            friction={2}
            overshootFriction={8}
        >
            {children}
        </Swipeable>
    );
};

const styles = StyleSheet.create({
    leftAction: {
        flex: 1,
        backgroundColor: '#34C759', // Green
        justifyContent: 'center',
        alignItems: 'flex-start', // Text on left
        paddingLeft: 20,
        borderRadius: 12,
        marginBottom: 12,
    },
    rightAction: {
        flex: 1,
        backgroundColor: '#FF3B30', // Red
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingRight: 20,
        borderRadius: 12,
        marginBottom: 12,
    },
    actionText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
        backgroundColor: 'transparent',
        padding: 10,
    },
});

export default SwipeableRow;
