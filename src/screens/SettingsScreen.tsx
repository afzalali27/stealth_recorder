import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    TextInput,
    Switch,
    Alert,
    AppState,
    ToastAndroid,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { STORAGE_KEYS, saveSetting, loadSettings as loadFromManager } from '../services/SettingsManager';
import { NotificationListener, NotificationPermissionStatus } from '../native/NotificationListener';
import { isCaptureEnabled, setCaptureEnabled } from '../services/NotificationService';
import { Colors, Typography, Spacing, BorderRadius, Layout } from '../constants/styles';

interface SettingsScreenProps {
    onBack: () => void;
    onViewNotifications: () => void;
}

// Platform-constant, so it lives outside the component (keeps it out of effect deps).
const NOTIFICATIONS_SUPPORTED = NotificationListener.isAvailable();

export default function SettingsScreen({ onBack, onViewNotifications }: SettingsScreenProps) {
    const [callerName, setCallerName] = useState('Unknown Caller');
    const [callerNumber, setCallerNumber] = useState('+1 (555) 123-4567');
    const [defaultCamera, setDefaultCamera] = useState<'front' | 'back'>('back');
    const [appLockEnabled, setAppLockEnabled] = useState(false);
    const [captureNotifications, setCaptureNotifications] = useState(false);
    const [notifPermission, setNotifPermission] = useState<NotificationPermissionStatus>('unknown');

    useEffect(() => {
        loadSettings();
    }, []);

    // Re-check notification access when returning from the system settings screen.
    useEffect(() => {
        if (!NOTIFICATIONS_SUPPORTED) return;
        const sub = AppState.addEventListener('change', (state) => {
            if (state === 'active') {
                NotificationListener.getPermissionStatus().then(setNotifPermission);
            }
        });
        return () => sub.remove();
    }, []);

    const loadSettings = async () => {
        try {
            const settings = await loadFromManager();
            setCallerName(settings.callerName);
            setCallerNumber(settings.callerNumber);
            setDefaultCamera(settings.defaultCamera);
            setAppLockEnabled(settings.appLockEnabled);

            if (NOTIFICATIONS_SUPPORTED) {
                setCaptureNotifications(await isCaptureEnabled());
                setNotifPermission(await NotificationListener.getPermissionStatus());
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    };

    const handleToggleCapture = async (value: boolean) => {
        setCaptureNotifications(value);
        await setCaptureEnabled(value);

        if (value) {
            const status = await NotificationListener.getPermissionStatus();
            setNotifPermission(status);
            if (status !== 'authorized') {
                Alert.alert(
                    'Notification Access Needed',
                    'To log notifications, grant this app "Notification access" on the next screen. Nothing is sent anywhere — captures stay on this device.',
                    [
                        { text: 'Not now', style: 'cancel' },
                        { text: 'Open settings', onPress: () => NotificationListener.requestPermission() },
                    ]
                );
            }
        }
    };

    const saveSettings = async () => {
        try {
            await Promise.all([
                saveSetting(STORAGE_KEYS.CALLER_NAME, callerName),
                saveSetting(STORAGE_KEYS.CALLER_NUMBER, callerNumber),
                saveSetting(STORAGE_KEYS.DEFAULT_CAMERA, defaultCamera),
                saveSetting(STORAGE_KEYS.APP_LOCK_ENABLED, appLockEnabled.toString()),
            ]);

            if (Platform.OS === 'android') {
                ToastAndroid.show('Settings saved', ToastAndroid.SHORT);
            }
            onBack();
        } catch (error) {
            console.error('Error saving settings:', error);
            if (Platform.OS === 'android') {
                ToastAndroid.show('Failed to save settings', ToastAndroid.LONG);
            } else {
                Alert.alert('Error', 'Failed to save settings');
            }
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primary} />
                </TouchableOpacity>
                <Text style={styles.title}>SETTINGS</Text>
                <View style={styles.placeholder} />
            </View>

            <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
                {/* Fake Call Settings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Fake Call Settings</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Caller Name</Text>
                        <TextInput
                            style={styles.input}
                            value={callerName}
                            onChangeText={setCallerName}
                            placeholder="Enter caller name"
                            placeholderTextColor={Colors.textSecondary}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Caller Number</Text>
                        <TextInput
                            style={styles.input}
                            value={callerNumber}
                            onChangeText={setCallerNumber}
                            placeholder="Enter phone number"
                            placeholderTextColor={Colors.textSecondary}
                            keyboardType="phone-pad"
                        />
                    </View>
                </View>

                {/* Camera Settings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Camera Settings</Text>

                    <View style={styles.optionRow}>
                        <Text style={styles.optionLabel}>Default Camera</Text>
                        <View style={styles.cameraToggle}>
                            <TouchableOpacity
                                style={[
                                    styles.cameraToggleButton,
                                    defaultCamera === 'back' && styles.cameraToggleButtonActive,
                                ]}
                                onPress={() => setDefaultCamera('back')}
                            >
                                <Text
                                    style={[
                                        styles.cameraToggleText,
                                        defaultCamera === 'back' && styles.cameraToggleTextActive,
                                    ]}
                                >
                                    Rear
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.cameraToggleButton,
                                    defaultCamera === 'front' && styles.cameraToggleButtonActive,
                                ]}
                                onPress={() => setDefaultCamera('front')}
                            >
                                <Text
                                    style={[
                                        styles.cameraToggleText,
                                        defaultCamera === 'front' && styles.cameraToggleTextActive,
                                    ]}
                                >
                                    Front
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                {/* Security Settings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Security</Text>

                    <View style={styles.optionRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.optionLabel}>Biometric Lock</Text>
                            <Text style={styles.optionDescription}>
                                Use fingerprint or device PIN to open app
                            </Text>
                        </View>
                        <Switch
                            value={appLockEnabled}
                            onValueChange={setAppLockEnabled}
                            trackColor={{ false: Colors.border, true: Colors.primary }}
                            thumbColor="#FFFFFF"
                        />
                    </View>
                </View>

                {/* Notification Capture (Android only) */}
                {NOTIFICATIONS_SUPPORTED && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Notification Capture</Text>

                        <View style={styles.optionRow}>
                            <View style={{ flex: 1, marginRight: Spacing.md }}>
                                <Text style={styles.optionLabel}>Capture Notifications</Text>
                                <Text style={styles.optionDescription}>
                                    Log incoming notifications to this device so you can read back ones
                                    you missed. Stays local — nothing is sent anywhere.
                                </Text>
                            </View>
                            <Switch
                                value={captureNotifications}
                                onValueChange={handleToggleCapture}
                                trackColor={{ false: Colors.border, true: Colors.primary }}
                                thumbColor="#FFFFFF"
                            />
                        </View>

                        {captureNotifications && notifPermission !== 'authorized' && (
                            <TouchableOpacity
                                style={styles.permissionRow}
                                onPress={() => NotificationListener.requestPermission()}
                            >
                                <Ionicons name="alert-circle-outline" size={18} color={Colors.accent} />
                                <Text style={styles.permissionText}>
                                    Notification access not granted — tap to open settings
                                </Text>
                            </TouchableOpacity>
                        )}

                        <TouchableOpacity style={styles.linkRow} onPress={onViewNotifications}>
                            <Text style={styles.linkText}>View captured notifications</Text>
                            <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>
                )}

                {/* About */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>About</Text>
                    <View style={styles.aboutItem}>
                        <Text style={styles.aboutLabel}>Version</Text>
                        <Text style={styles.aboutValue}>1.0.0</Text>
                    </View>
                    <View style={styles.aboutItem}>
                        <Text style={styles.aboutLabel}>Build</Text>
                        <Text style={styles.aboutValue}>2026.01.07</Text>
                    </View>
                </View>

                {/* Save Button */}
                <TouchableOpacity style={styles.saveButton} onPress={saveSettings}>
                    <Ionicons name="checkmark-circle" size={24} color="#FFFFFF" />
                    <Text style={styles.saveButtonText}>Save Settings</Text>
                </TouchableOpacity>
            </ScrollView>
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
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Layout.screenPadding,
        paddingVertical: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    backButton: {
        padding: Spacing.sm,
    },
    title: {
        fontSize: Typography.sizes.xxl,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    placeholder: {
        width: 40,
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        padding: Layout.screenPadding,
    },
    section: {
        marginBottom: Spacing.xl,
    },
    sectionTitle: {
        fontSize: Typography.sizes.lg,
        fontWeight: Typography.weights.semibold,
        color: Colors.text,
        marginBottom: Spacing.md,
    },
    inputGroup: {
        marginBottom: Spacing.md,
    },
    inputLabel: {
        fontSize: Typography.sizes.sm,
        color: Colors.textSecondary,
        marginBottom: Spacing.sm,
    },
    input: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.md,
        fontSize: Typography.sizes.md,
        color: Colors.text,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    optionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    optionLabel: {
        fontSize: Typography.sizes.md,
        color: Colors.text,
        fontWeight: Typography.weights.medium,
    },
    optionDescription: {
        fontSize: Typography.sizes.sm,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    permissionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.sm,
    },
    permissionText: {
        flex: 1,
        marginLeft: Spacing.sm,
        fontSize: Typography.sizes.sm,
        color: Colors.accent,
    },
    linkRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    linkText: {
        fontSize: Typography.sizes.md,
        color: Colors.text,
        fontWeight: Typography.weights.medium,
    },
    cameraToggle: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.sm,
        padding: 2,
    },
    cameraToggleButton: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.sm,
    },
    cameraToggleButtonActive: {
        backgroundColor: Colors.primary,
    },
    cameraToggleText: {
        fontSize: Typography.sizes.sm,
        color: Colors.textSecondary,
    },
    cameraToggleTextActive: {
        color: '#FFFFFF',
        fontWeight: Typography.weights.semibold,
    },
    aboutItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: Spacing.sm,
    },
    aboutLabel: {
        fontSize: Typography.sizes.md,
        color: Colors.textSecondary,
    },
    aboutValue: {
        fontSize: Typography.sizes.md,
        color: Colors.text,
    },
    saveButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primary,
        paddingVertical: Spacing.lg,
        borderRadius: BorderRadius.sm,
        marginTop: Spacing.lg,
    },
    saveButtonText: {
        fontSize: Typography.sizes.lg,
        fontWeight: Typography.weights.bold,
        color: '#FFFFFF',
        marginLeft: Spacing.sm,
    },
});
