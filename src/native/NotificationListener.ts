import { Platform } from 'react-native';
import RNAndroidNotificationListener, {
    RNAndroidNotificationListenerHeadlessJsName,
} from 'react-native-android-notification-listener';

export type NotificationPermissionStatus = 'authorized' | 'denied' | 'unknown';

/**
 * Thin wrapper around react-native-android-notification-listener. Android-only; every
 * method is a safe no-op on other platforms so callers don't need their own guards.
 *
 * Reading status-bar notifications requires the user to grant "Notification access"
 * in the system settings — there is no silent way to enable it, the OS enforces the
 * visible toggle. This feature is for logging the device owner's own notifications.
 */
export const NotificationListener = {
    headlessTaskName: RNAndroidNotificationListenerHeadlessJsName,

    isAvailable(): boolean {
        return Platform.OS === 'android' && !!RNAndroidNotificationListener;
    },

    async getPermissionStatus(): Promise<NotificationPermissionStatus> {
        if (Platform.OS !== 'android' || !RNAndroidNotificationListener) return 'unknown';
        try {
            return (await RNAndroidNotificationListener.getPermissionStatus()) as NotificationPermissionStatus;
        } catch {
            return 'unknown';
        }
    },

    /** Opens the system "Notification access" settings screen so the user can grant it. */
    requestPermission(): void {
        if (Platform.OS !== 'android' || !RNAndroidNotificationListener) return;
        try {
            RNAndroidNotificationListener.requestPermission();
        } catch {
            // ignore — nothing we can do if the settings intent can't be launched
        }
    },
};
