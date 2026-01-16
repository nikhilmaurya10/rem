import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, FlatList, TouchableOpacity, Image, ImageSourcePropType } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StorageService } from '../services/storage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Import the generated images
const ONBOARDING_IMAGES = {
    neverForget: require('../../assets/images/onboarding_1.png'),
    smartNotifications: require('../../assets/images/onboarding_2.png'),
    syncEverywhere: require('../../assets/images/onboarding_3.png'),
};

interface OnboardingPageData {
    id: string;
    title: string;
    subtitle: string;
    image: ImageSourcePropType;
}

const PAGES: OnboardingPageData[] = [
    {
        id: '1',
        title: 'Never Forget',
        subtitle: 'Set reminders with urgency levels — Normal, Important, or Urgent — to prioritize what matters most.',
        image: ONBOARDING_IMAGES.neverForget,
    },
    {
        id: '2',
        title: 'Smart Notifications',
        subtitle: 'Progressive snooze options and overdue alerts keep you on track without being annoying.',
        image: ONBOARDING_IMAGES.smartNotifications,
    },
    {
        id: '3',
        title: 'Sync Everywhere',
        subtitle: 'Sign in once and access your reminders on any device. Your data is always safe in the cloud.',
        image: ONBOARDING_IMAGES.syncEverywhere,
    },
];

interface OnboardingScreenProps {
    onFinish: () => void;
}

const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onFinish }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef<FlatList>(null);
    const insets = useSafeAreaInsets();

    const handleNext = async () => {
        if (currentIndex < PAGES.length - 1) {
            flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
        } else {
            await StorageService.setHasSeenOnboarding(true);
            onFinish();
        }
    };

    const handleSkip = async () => {
        await StorageService.setHasSeenOnboarding(true);
        onFinish();
    };

    const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
        if (viewableItems.length > 0) {
            setCurrentIndex(viewableItems[0].index || 0);
        }
    }).current;

    const renderPage = ({ item }: { item: OnboardingPageData }) => (
        <View style={styles.page}>
            {/* Illustration image */}
            <View style={styles.imageContainer}>
                <Image
                    source={item.image}
                    style={styles.illustration}
                    resizeMode="contain"
                />
            </View>

            {/* Text content */}
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.subtitle}>{item.subtitle}</Text>
        </View>
    );

    const isLastPage = currentIndex === PAGES.length - 1;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Skip button */}
            {!isLastPage && (
                <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                    <Text style={styles.skipText}>Skip</Text>
                </TouchableOpacity>
            )}

            {/* Pages */}
            <FlatList
                ref={flatListRef}
                data={PAGES}
                renderItem={renderPage}
                keyExtractor={(item) => item.id}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
                getItemLayout={(_, index) => ({
                    length: SCREEN_WIDTH,
                    offset: SCREEN_WIDTH * index,
                    index,
                })}
            />

            {/* Bottom section */}
            <View style={[styles.bottomSection, { paddingBottom: 20 + insets.bottom }]}>
                {/* Dot indicators */}
                <View style={styles.dotsContainer}>
                    {PAGES.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.dot,
                                currentIndex === index && styles.dotActive,
                            ]}
                        />
                    ))}
                </View>

                {/* Action button */}
                <TouchableOpacity style={styles.actionButton} onPress={handleNext}>
                    <Text style={styles.actionButtonText}>
                        {isLastPage ? 'Get Started' : 'Next'}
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
    skipButton: {
        position: 'absolute',
        top: 60,
        right: 20,
        zIndex: 10,
        padding: 8,
    },
    skipText: {
        fontSize: 16,
        color: '#8E8E93',
    },
    page: {
        width: SCREEN_WIDTH,
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    imageContainer: {
        width: SCREEN_WIDTH - 80,
        height: 280,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 40,
    },
    illustration: {
        width: '100%',
        height: '100%',
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 16,
    },
    subtitle: {
        fontSize: 17,
        color: '#8E8E93',
        textAlign: 'center',
        lineHeight: 24,
    },
    bottomSection: {
        paddingHorizontal: 24,
    },
    dotsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 24,
        gap: 8,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#3A3A3C',
    },
    dotActive: {
        backgroundColor: '#0A84FF',
        width: 24,
    },
    actionButton: {
        backgroundColor: '#0A84FF',
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
    },
    actionButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
});

export default OnboardingScreen;
