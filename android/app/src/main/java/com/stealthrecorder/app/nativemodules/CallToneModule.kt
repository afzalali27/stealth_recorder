package com.stealthrecorder.app.nativemodules

import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Plays a real, continuously-repeating call ringback tone using Android's native
 * [ToneGenerator]. TONE_SUP_RINGTONE is the telecom supervisory ringback (440+480 Hz).
 *
 * On most devices a single startTone(TONE_SUP_RINGTONE, -1) plays the cadence only once
 * and stops, so we drive the US ringback cadence ourselves on a Handler: a 2s tone burst
 * every 6s (2s on / 4s off), repeating until stop() is called. This is far more reliable
 * than looping a generated WAV through expo-av, which drops the loop while the mic records.
 */
class CallToneModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    private var toneGenerator: ToneGenerator? = null
    private val handler = Handler(Looper.getMainLooper())
    private var playing = false

    companion object {
        private const val RING_MS = 2000      // tone burst length (US ringback "on")
        private const val CYCLE_MS = 6000L    // full cadence period (2s on + 4s off)
        private const val TAG = "CallTone"
    }

    override fun getName(): String = "CallTone"

    // Re-arms the ringback burst every cadence period for as long as we're playing.
    private val ringbackCycle = object : Runnable {
        override fun run() {
            if (!playing) return
            try {
                toneGenerator?.startTone(ToneGenerator.TONE_SUP_RINGTONE, RING_MS)
            } catch (e: Exception) {
                Log.d(TAG, "startTone failed: ${e.message}")
            }
            handler.postDelayed(this, CYCLE_MS)
        }
    }

    @ReactMethod
    fun start(promise: Promise) {
        try {
            stopInternal()
            // STREAM_MUSIC -> routes to the loudspeaker, matching the "Speaker" button.
            toneGenerator = ToneGenerator(AudioManager.STREAM_MUSIC, 80)
            playing = true
            handler.post(ringbackCycle) // first burst immediately, then every CYCLE_MS
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("tone_start_failed", e.message, e)
        }
    }

    @ReactMethod
    fun stop(promise: Promise) {
        stopInternal()
        promise.resolve(true)
    }

    private fun stopInternal() {
        playing = false
        handler.removeCallbacks(ringbackCycle)
        try {
            toneGenerator?.stopTone()
            toneGenerator?.release()
        } catch (_: Exception) {
        }
        toneGenerator = null
    }

    override fun invalidate() {
        stopInternal()
        super.invalidate()
    }
}
