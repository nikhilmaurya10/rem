import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Clean bell for the center
const CENTER_IMAGE = require('../../assets/images/rem_splash_center.png');

interface SplashScreenProps {
    onFinish: () => void;
}

const DOT_SIZE = 16;
const ORBIT_RADIUS_X = 90;
const ORBIT_RADIUS_Y = 35; // Flattened for 3D effect

const AnimatedDot = ({
    animValue,
    offset,
    color
}: {
    animValue: Animated.Value,
    offset: number,
    color: string
}) => {
    // Input range 0-1 covers 0-2PI
    // We add offset (0-1) to start at different positions

    const inputRange = [0, 1];

    const translateX = animValue.interpolate({
        inputRange,
        outputRange: [ORBIT_RADIUS_X * Math.cos(offset), ORBIT_RADIUS_X * Math.cos(offset + Math.PI * 2)],
    });

    const translateY = animValue.interpolate({
        inputRange,
        outputRange: [ORBIT_RADIUS_Y * Math.sin(offset), ORBIT_RADIUS_Y * Math.sin(offset + Math.PI * 2)],
    });

    const scale = animValue.interpolate({
        inputRange,
        outputRange: [
            1 + 0.3 * Math.sin(offset + Math.PI / 2), // Front/Back scale effect
            1 + 0.3 * Math.sin(offset + Math.PI * 2 + Math.PI / 2)
        ],
    });

    const opacity = animValue.interpolate({
        inputRange,
        outputRange: [
            0.6 + 0.4 * Math.sin(offset + Math.PI / 2),
            0.6 + 0.4 * Math.sin(offset + Math.PI * 2 + Math.PI / 2)
        ],
    });

    // Z-Index simulation? 
    // In RN, purely ordering views is z-index. We can't easily animate zIndex.
    // However, just scale and opacity usually sells it enough.

    return (
        <Animated.View
            style={[
                styles.dot,
                {
                    backgroundColor: color,
                    transform: [
                        { translateX },
                        { translateY },
                        { scale },
                    ],
                    opacity,
                    // Add glow via shadow
                    shadowColor: color,
                    shadowOpacity: 1,
                    shadowRadius: 10,
                },
            ]}
        />
    );
};

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
    const loopAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.9)).current;

    useEffect(() => {
        // Start infinite orbit loop
        Animated.loop(
            Animated.timing(loopAnim, {
                toValue: 1,
                duration: 3000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        ).start();

        // Reveal animation
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                friction: 8,
                tension: 40,
                useNativeDriver: true,
            }),
        ]).start();

        // Finish after delay
        const timer = setTimeout(() => {
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 400,
                useNativeDriver: true,
            }).start(() => onFinish());
        }, 3500); // Slightly longer to appreciate animation

        return () => clearTimeout(timer);
    }, []);

    return (
        <SafeAreaView style={styles.container}>
            <Animated.View
                style={[
                    styles.content,
                    {
                        opacity: fadeAnim,
                        transform: [{ scale: scaleAnim }],
                    },
                ]}
            >
                {/* Center Bell */}
                <View style={styles.visualContainer}>
                    {/* Dots Container - Centered */}
                    <View style={styles.orbitContainer}>
                        {/* Dot 1: Blue - Start at 0 deg */}
                        <AnimatedDot animValue={loopAnim} offset={0} color="#0A84FF" />

                        {/* Dot 2: Orange - Start at 120 deg */}
                        <AnimatedDot animValue={loopAnim} offset={(2 * Math.PI) / 3} color="#FF9500" />

                        {/* Dot 3: Red - Start at 240 deg */}
                        <AnimatedDot animValue={loopAnim} offset={(4 * Math.PI) / 3} color="#FF3B30" />
                    </View>

                    <Image
                        source={CENTER_IMAGE}
                        style={styles.bellImage}
                        resizeMode="contain"
                    />
                </View>

                {/* App Name */}
                <View style={styles.textContainer}>
                    <Text style={styles.appName}>Rem</Text>
                    <Text style={styles.tagline}>Never Forget.</Text>
                </View>

            </Animated.View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    visualContainer: {
        width: 250,
        height: 250,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 40,
    },
    bellImage: {
        width: 180,
        height: 180,
        zIndex: 1,
    },
    orbitContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2, // Technically dots pass in front and behind. 
        // Since we can't z-sort per frame easily, we keep them 'around'
    },
    dot: {
        width: DOT_SIZE,
        height: DOT_SIZE,
        borderRadius: DOT_SIZE / 2,
        position: 'absolute',
        shadowOffset: { width: 0, height: 0 },
        elevation: 5,
    },
    textContainer: {
        alignItems: 'center',
    },
    appName: {
        fontSize: 48,
        fontWeight: 'bold',
        color: '#FFFFFF',
        letterSpacing: 1,
        marginBottom: 8,
        textShadowColor: 'rgba(10, 132, 255, 0.5)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 20,
    },
    tagline: {
        fontSize: 17,
        color: '#8E8E93',
        letterSpacing: 2,
    },
});

export default SplashScreen;
