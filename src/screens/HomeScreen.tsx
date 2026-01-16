import React, { useState, useMemo, useRef } from 'react';
import { View, Text, SectionList, TouchableOpacity, StyleSheet, FlatList, Dimensions } from 'react-native';
import { useReminders } from '../context/ReminderContext';
import ReminderCard from '../components/ReminderCard';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { groupActiveReminders, groupCompletedReminders, ReminderSection, isOverdueForSection, getTimeUntilString } from '../utils/reminderHelpers';
import { URGENCY_CONFIG } from '../types';

const SCREEN_WIDTH = Dimensions.get('window').width;
const OVERDUE_CARD_WIDTH = SCREEN_WIDTH - 32 - 72; // 16 padding each side, 72 for FAB area

type TabType = 'active' | 'completed';

const HomeScreen = () => {
    const { reminders, loading, toggleComplete, deleteReminder, user } = useReminders();
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const insets = useSafeAreaInsets();
    const [activeTab, setActiveTab] = useState<TabType>('active');

    // Group reminders into sections (all active sections including overdue)
    const sections = useMemo((): ReminderSection[] => {
        if (activeTab === 'active') {
            return groupActiveReminders(reminders);
        }
        return groupCompletedReminders(reminders);
    }, [reminders, activeTab]);

    const activeCount = reminders.filter(r => !r.isCompleted).length;
    const completedCount = reminders.filter(r => r.isCompleted).length;

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <Text style={styles.loadingText}>Loading...</Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Reminders</Text>
                <TouchableOpacity
                    style={styles.profileButton}
                    onPress={() => navigation.navigate('Auth')}
                >
                    {user?.email ? (
                        <Text style={styles.profileInitial}>
                            {user.email.charAt(0).toUpperCase()}
                        </Text>
                    ) : (
                        <Text style={styles.profileIcon}>👤</Text>
                    )}
                </TouchableOpacity>
            </View>

            {/* Tab Bar */}
            <View style={styles.tabBar}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'active' && styles.activeTab]}
                    onPress={() => setActiveTab('active')}
                >
                    <Text style={[styles.tabText, activeTab === 'active' && styles.activeTabText]}>
                        Active {activeCount > 0 && `(${activeCount})`}
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'completed' && styles.activeTab]}
                    onPress={() => setActiveTab('completed')}
                >
                    <Text style={[styles.tabText, activeTab === 'completed' && styles.activeTabText]}>
                        Completed {completedCount > 0 && `(${completedCount})`}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Section List */}
            <SectionList
                sections={sections}
                keyExtractor={(item) => item.id}
                renderSectionHeader={({ section }) => (
                    <View style={styles.sectionHeader}>
                        <View style={[styles.sectionDot, { backgroundColor: section.color }]} />
                        <Text style={[styles.sectionTitle, { color: section.color }]}>
                            {section.title}
                        </Text>
                        <Text style={styles.sectionCount}>{section.data.length}</Text>
                    </View>
                )}
                renderItem={({ item }) => (
                    <ReminderCard
                        reminder={item}
                        onComplete={() => {
                            if (!item.isCompleted) {
                                toggleComplete(item.id, true);
                            }
                        }}
                        onDelete={() => deleteReminder(item.id)}
                    />
                )}
                stickySectionHeadersEnabled={false}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyEmoji}>
                            {activeTab === 'active' ? '🎉' : '📝'}
                        </Text>
                        <Text style={styles.emptyText}>
                            {activeTab === 'active'
                                ? 'No active reminders!\nTap + to add one.'
                                : 'No completed reminders yet.'}
                        </Text>
                    </View>
                }
            />

            {/* FAB */}
            <TouchableOpacity
                style={[styles.fab, { bottom: 16 + insets.bottom }]}
                onPress={() => navigation.navigate('AddReminder')}
            >
                <Text style={styles.fabIcon}>+</Text>
            </TouchableOpacity>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    loadingText: {
        color: '#FFFFFF',
        textAlign: 'center',
        marginTop: 50,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 12,
    },
    title: {
        fontSize: 34,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    profileButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#1C1C1E',
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileIcon: {
        fontSize: 20,
    },
    profileInitial: {
        fontSize: 18,
        fontWeight: '600',
        color: '#0A84FF',
    },
    tabBar: {
        flexDirection: 'row',
        marginHorizontal: 16,
        marginBottom: 16,
        backgroundColor: '#1C1C1E',
        borderRadius: 10,
        padding: 4,
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 8,
    },
    activeTab: {
        backgroundColor: '#2C2C2E',
    },
    tabText: {
        fontSize: 15,
        color: '#8E8E93',
        fontWeight: '500',
    },
    activeTabText: {
        color: '#FFFFFF',
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 100,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        marginBottom: 12,
    },
    sectionDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '600',
        flex: 1,
    },
    sectionCount: {
        fontSize: 14,
        color: '#8E8E93',
    },
    emptyContainer: {
        alignItems: 'center',
        paddingTop: 80,
    },
    emptyEmoji: {
        fontSize: 48,
        marginBottom: 16,
    },
    emptyText: {
        fontSize: 17,
        color: '#8E8E93',
        textAlign: 'center',
        lineHeight: 24,
    },
    // Floating Overdue Cards
    overdueWrapper: {
        position: 'absolute',
        left: 16,
        right: 80, // Align with FAB
    },
    overdueCard: {
        backgroundColor: '#1C1C1E',
        borderRadius: 14,
        padding: 14,
        marginRight: 12,
        borderWidth: 1,
        borderColor: '#FF3B30',
        shadowColor: '#FF3B30',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
        elevation: 4,
    },
    overdueCardRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    overdueDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    overdueCardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
        flex: 1,
    },
    recurrenceIcon: {
        fontSize: 14,
        color: '#007AFF',
        marginLeft: 6,
    },
    overdueCardStatus: {
        fontSize: 13,
        color: '#FF3B30',
        fontWeight: '500',
    },
    dotContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 10,
        gap: 6,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#3A3A3C',
    },
    dotActive: {
        backgroundColor: '#FF3B30',
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    // FAB
    fab: {
        position: 'absolute',
        right: 16,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#0A84FF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#0A84FF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    fabIcon: {
        fontSize: 28,
        color: '#FFFFFF',
        fontWeight: '300',
    },
});

export default HomeScreen;
