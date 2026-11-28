import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    RefreshControl,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography } from '../constants/styles';
import { CapturedNotification } from '../types';
import { clearCapturedNotifications, getCapturedNotifications } from '../services/NotificationService';

interface NotificationsScreenProps {
    onBack: () => void;
}

const formatStamp = (value: number) => new Date(value).toLocaleString();

export default function NotificationsScreen({ onBack }: NotificationsScreenProps) {
    const [items, setItems] = useState<CapturedNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const load = async () => {
        try {
            setItems(await getCapturedNotifications());
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const clearAll = () => {
        if (items.length === 0) return;
        Alert.alert('Clear Notifications', 'Delete all captured notifications? This cannot be undone.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Clear',
                style: 'destructive',
                onPress: async () => {
                    await clearCapturedNotifications();
                    await load();
                },
            },
        ]);
    };

    const renderItem = ({ item }: { item: CapturedNotification }) => (
        <View style={styles.item}>
            <View style={styles.avatar}>
                <Ionicons name="notifications" size={20} color={Colors.textSecondary} />
            </View>
            <View style={styles.info}>
                <View style={styles.topLine}>
                    <Text style={styles.app} numberOfLines={1}>{item.app}</Text>
                    <Text style={styles.time}>{formatStamp(item.time)}</Text>
                </View>
                {item.title ? (
                    <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                ) : null}
                {item.text ? (
                    <Text style={styles.text} numberOfLines={3}>{item.text}</Text>
                ) : null}
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Notifications</Text>
                <TouchableOpacity onPress={clearAll} style={styles.iconButton}>
                    <Ionicons name="trash-outline" size={20} color={Colors.error} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={Colors.primary} style={styles.loader} />
            ) : items.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="notifications-off-outline" size={72} color={Colors.textSecondary} />
                    <Text style={styles.emptyTitle}>No notifications captured</Text>
                    <Text style={styles.emptyText}>
                        Turn on Notification Capture in Settings and grant notification access. New
                        notifications will be logged here.
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => {
                                setRefreshing(true);
                                load();
                            }}
                            tintColor={Colors.primary}
                        />
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    backButton: { padding: Spacing.sm },
    headerTitle: {
        flex: 1,
        fontSize: Typography.sizes.lg,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        textAlign: 'center',
        marginHorizontal: Spacing.md,
    },
    iconButton: { padding: Spacing.sm },
    loader: { marginTop: 32 },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    emptyTitle: {
        marginTop: 18,
        color: Colors.text,
        fontSize: Typography.sizes.lg,
        fontWeight: Typography.weights.semibold,
    },
    emptyText: {
        marginTop: 10,
        color: Colors.textSecondary,
        fontSize: Typography.sizes.sm,
        textAlign: 'center',
        lineHeight: 20,
    },
    listContent: { paddingHorizontal: Spacing.md },
    item: {
        flexDirection: 'row',
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.sm,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.border,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: Spacing.md,
        marginTop: 2,
    },
    info: { flex: 1 },
    topLine: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    app: {
        flex: 1,
        color: Colors.batBlue,
        fontSize: Typography.sizes.xs,
        fontWeight: Typography.weights.semibold,
        textTransform: 'capitalize',
        marginRight: Spacing.sm,
    },
    time: {
        color: Colors.textSecondary,
        fontSize: Typography.sizes.xs,
    },
    title: {
        color: Colors.text,
        fontSize: Typography.sizes.md,
        fontWeight: Typography.weights.semibold,
        marginBottom: 2,
    },
    text: {
        color: Colors.textSecondary,
        fontSize: Typography.sizes.sm,
        lineHeight: 19,
    },
});
