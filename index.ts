import { registerRootComponent } from 'expo';
import { AppRegistry, Platform } from 'react-native';
import App from './App';
import { NotificationListener } from './src/native/NotificationListener';
import { handleCapturedNotification } from './src/services/NotificationService';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

// Background task that receives status-bar notifications and logs them locally.
// Runs in a separate JS context (headless), even when the app isn't in the
// foreground. It only stores anything while capture is toggled on in Settings.
if (Platform.OS === 'android') {
    const headlessNotificationListener = async ({ notification }: { notification?: string }) => {
        if (notification) {
            await handleCapturedNotification(notification);
        }
    };

    AppRegistry.registerHeadlessTask(
        NotificationListener.headlessTaskName,
        () => headlessNotificationListener
    );
}
