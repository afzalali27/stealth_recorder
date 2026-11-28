import * as FileSystem from 'expo-file-system/legacy';
import { CapturedNotification } from '../types';

/**
 * Local, on-device store for captured status-bar notifications. Nothing leaves the
 * device — this exists so the owner can read back notifications they missed.
 *
 * Both the capture flag and the log live in plain files (not SecureStore) because the
 * background headless task that writes them runs in a separate JS context where the
 * file-based services are the reliable option.
 */

const LOG_PATH = `${FileSystem.documentDirectory || ''}captured_notifications.json`;
const PREFS_PATH = `${FileSystem.documentDirectory || ''}notification_prefs.json`;

// Keep the log bounded so it can't grow without limit on a busy device.
const MAX_ENTRIES = 500;

async function readPrefs(): Promise<{ enabled: boolean }> {
    try {
        const info = await FileSystem.getInfoAsync(PREFS_PATH);
        if (!info.exists) return { enabled: false };
        const raw = await FileSystem.readAsStringAsync(PREFS_PATH, { encoding: 'utf8' });
        const parsed = JSON.parse(raw);
        return { enabled: parsed?.enabled === true };
    } catch {
        return { enabled: false };
    }
}

export async function isCaptureEnabled(): Promise<boolean> {
    return (await readPrefs()).enabled;
}

export async function setCaptureEnabled(enabled: boolean): Promise<void> {
    await FileSystem.writeAsStringAsync(PREFS_PATH, JSON.stringify({ enabled }), {
        encoding: 'utf8',
    });
}

async function readLog(): Promise<CapturedNotification[]> {
    try {
        const info = await FileSystem.getInfoAsync(LOG_PATH);
        if (!info.exists) return [];
        const raw = await FileSystem.readAsStringAsync(LOG_PATH, { encoding: 'utf8' });
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

async function writeLog(items: CapturedNotification[]): Promise<void> {
    await FileSystem.writeAsStringAsync(LOG_PATH, JSON.stringify(items), { encoding: 'utf8' });
}

export async function getCapturedNotifications(): Promise<CapturedNotification[]> {
    const items = await readLog();
    return items.sort((a, b) => b.time - a.time);
}

export async function clearCapturedNotifications(): Promise<void> {
    await FileSystem.deleteAsync(LOG_PATH, { idempotent: true });
}

/**
 * Entry point for the background headless task. `raw` is the JSON string the native
 * listener delivers (see the library's payload shape). We keep only the fields worth
 * reading back and drop the base64 icon/image blobs to keep storage small.
 */
export async function handleCapturedNotification(raw: string): Promise<void> {
    if (!(await isCaptureEnabled())) return;

    let parsed: Record<string, unknown>;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return;
    }

    const app = typeof parsed.app === 'string' ? parsed.app : 'unknown';
    const title = typeof parsed.title === 'string' ? parsed.title : '';
    const text =
        (typeof parsed.text === 'string' && parsed.text) ||
        (typeof parsed.bigText === 'string' && parsed.bigText) ||
        (typeof parsed.subText === 'string' && parsed.subText) ||
        '';

    // Skip empty, contentless notifications (e.g. silent group summaries).
    if (!title && !text) return;

    const rawTime = parsed.time;
    const time =
        typeof rawTime === 'number'
            ? rawTime
            : typeof rawTime === 'string' && !Number.isNaN(Number(rawTime))
            ? Number(rawTime)
            : Date.now();

    const item: CapturedNotification = {
        id: `${time}-${Math.random().toString(36).slice(2)}`,
        app,
        title,
        text,
        time,
    };

    const items = await readLog();
    items.unshift(item);
    await writeLog(items.slice(0, MAX_ENTRIES));
}
