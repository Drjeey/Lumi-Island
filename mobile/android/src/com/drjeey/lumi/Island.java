package com.drjeey.lumi;

import android.accessibilityservice.AccessibilityService;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.KeyguardManager;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.res.Configuration;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Rect;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.hardware.display.DisplayManager;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Display;
import android.view.DisplayCutout;
import android.view.Gravity;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;

import java.util.ArrayList;
import java.util.List;

/**
 * Lumi's island: a black pill around the front camera, with Lumi inside it, that opens into a music player.
 * It is an accessibility service only because nothing else may draw over the status bar. It reads no screen
 * content and listens for no events (res/xml/island.xml).
 */
public class Island extends AccessibilityService {
    static Island on;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final List<MediaController> players = new ArrayList<>();
    private WindowManager windows;
    private MediaSessionManager sessions;
    private IslandView view;
    private WindowManager.LayoutParams place;
    private boolean watching;
    MediaController player;
    boolean torch;
    long timerEnd, timerLeft;   // the island's own timer: running until timerEnd, or paused with timerLeft
    private String torchId;
    private int ringer = -1, filter = -1;
    private boolean low;
    private long started;
    private long jolted, dizzied;
    private boolean sang, full, offline;
    private final Runnable lost = () -> {
        offline = true;
        say("Internet", "Offline", 0xFFFF453A);
        react(Face.CONFUSED);
    };
    private final ConnectivityManager.NetworkCallback net = new ConnectivityManager.NetworkCallback() {
        @Override
        public void onAvailable(Network n) {
            main.removeCallbacks(lost);
            if (offline) {
                offline = false;
                say("Internet", "Back", 0xFF30D158);
                react(Face.STARS);
            }
        }

        @Override
        public void onLost(Network n) {
            main.postDelayed(lost, 2500);   // moving from Wi-Fi to mobile data is not being offline
        }
    };
    private boolean feeling;
    /** Two hard jolts close together: someone is shaking the phone. */
    private final SensorEventListener shake = new SensorEventListener() {
        @Override
        public void onSensorChanged(SensorEvent e) {
            float x = e.values[0], y = e.values[1], z = e.values[2];
            if (x * x + y * y + z * z < 23 * 23) return;
            long now = SystemClock.elapsedRealtime();
            if (now - jolted > 120 && now - jolted < 700 && now - dizzied > 4000) {
                dizzied = now;
                react(Face.DIZZY);
            }
            if (now - jolted > 120) jolted = now;
        }

        @Override
        public void onAccuracyChanged(Sensor s, int accuracy) {
        }
    };

    void react(int mood) {
        if (view != null) view.react(mood);
    }

    /** Listens for shaking only while the screen is on, to spare the battery. */
    private void feel(boolean yes) {
        if (yes == feeling) return;
        feeling = yes;
        SensorManager s = getSystemService(SensorManager.class);
        Sensor a = s.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (a == null) return;
        if (yes) s.registerListener(shake, a, SensorManager.SENSOR_DELAY_UI);
        else s.unregisterListener(shake);
    }

    private final AlarmManager.OnAlarmListener timesUp = this::timesUp;
    private final CameraManager.TorchCallback lamp = new CameraManager.TorchCallback() {
        @Override
        public void onTorchModeChanged(String id, boolean now) {
            if (id.equals(torchId)) {
                if (now && !torch) react(Face.TORCH);
                torch = now;
                if (view != null) view.invalidate();
            }
        }
    };
    private final AudioDeviceCallback ears = new AudioDeviceCallback() {
        @Override
        public void onAudioDevicesAdded(AudioDeviceInfo[] added) {
            if (SystemClock.elapsedRealtime() - started < 2000) return;  // what was already there
            for (AudioDeviceInfo d : added) {
                int t = d.getType();
                if (d.isSink() && (t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                        || t == AudioDeviceInfo.TYPE_WIRED_HEADSET || (Build.VERSION.SDK_INT >= 31 && t == AudioDeviceInfo.TYPE_BLE_HEADSET))) {
                    say("Connected", d.getProductName(), 0xFF64D2FF);
                    react(Face.EARS);
                    return;
                }
            }
        }
    };

    private final MediaSessionManager.OnActiveSessionsChangedListener changed = this::follow;
    private final MediaController.Callback heard = new MediaController.Callback() {
        @Override
        public void onPlaybackStateChanged(PlaybackState s) {
            pick();
        }

        @Override
        public void onMetadataChanged(MediaMetadata m) {
            pick();
        }

        @Override
        public void onSessionDestroyed() {
            pick();
        }
    };

    private final BroadcastReceiver phone = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            String what = String.valueOf(i.getAction());
            if (what.equals(Intent.ACTION_POWER_CONNECTED)) charge();
            else if (what.equals(Intent.ACTION_BATTERY_CHANGED)) battery(i);
            else if (what.equals(AudioManager.RINGER_MODE_CHANGED_ACTION)) ringer(i.getIntExtra(AudioManager.EXTRA_RINGER_MODE, 2));
            else if (what.equals(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED)) quiet();
            else if (what.equals(Intent.ACTION_AIRPLANE_MODE_CHANGED)) {
                boolean on = i.getBooleanExtra("state", false);
                say("Airplane mode", on ? "On" : "Off", 0xFFFF9F0A);
                react(on ? Face.COOL : Face.HELLO);
            }
            else if (what.equals(Intent.ACTION_POWER_DISCONNECTED)) react(Face.UNPLUG);
            else if (what.equals("android.media.VOLUME_CHANGED_ACTION")) volume(i);
            else {
                if (what.equals(Intent.ACTION_SCREEN_OFF)) feel(false);
                else if (what.equals(Intent.ACTION_SCREEN_ON)) feel(true);
                show();
                if (what.equals(Intent.ACTION_USER_PRESENT)) wake();
            }
        }
    };

    /** The first unlock of a morning gets a stretch; the others a hello. */
    private void wake() {
        java.util.Calendar now = java.util.Calendar.getInstance();
        int day = now.get(java.util.Calendar.DAY_OF_YEAR), hour = now.get(java.util.Calendar.HOUR_OF_DAY);
        android.content.SharedPreferences store = getSharedPreferences("lumi", 0);
        if (hour >= 5 && hour < 12 && store.getInt("morning", 0) != day) {
            store.edit().putInt("morning", day).apply();
            say("Good morning", "", 0xFFFFD60A);
            react(Face.YAWN);
        } else {
            react(Face.HELLO);
        }
    }

    private void charge() {
        BatteryManager b = getSystemService(BatteryManager.class);
        Card c = new Card(Card.CHARGE);
        c.progress = b.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
        c.max = 100;
        c.color = 0xFF30D158;
        long left = Build.VERSION.SDK_INT >= 28 ? b.computeChargeTimeRemaining() : -1;
        c.text = left > 0 ? "~" + Math.max(1, left / 60000) + "m" : "";
        news(c);
        react(Face.PLUG);
    }

    /** Lumi only minds when the music gets very loud. */
    private void volume(Intent i) {
        if (i.getIntExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", -1) != AudioManager.STREAM_MUSIC) return;
        int now = i.getIntExtra("android.media.EXTRA_VOLUME_STREAM_VALUE", 0);
        int before = i.getIntExtra("android.media.EXTRA_PREV_VOLUME_STREAM_VALUE", now);
        int loud = getSystemService(AudioManager.class).getStreamMaxVolume(AudioManager.STREAM_MUSIC) * 4 / 5;
        if (now > loud && before <= loud) react(Face.LOUD);
    }

    private void battery(Intent i) {
        int now = i.getIntExtra(BatteryManager.EXTRA_LEVEL, 100) * 100 / Math.max(1, i.getIntExtra(BatteryManager.EXTRA_SCALE, 100));
        boolean wasFull = full;
        full = now >= 100 && i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0;
        if (full && !wasFull && SystemClock.elapsedRealtime() - started > 5000) {
            say("Battery", "Full", 0xFF30D158);
            react(Face.STARS);
        }
        boolean wasLow = low;
        low = now <= 20 && i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) == 0;
        if (low && !wasLow) {
            say("Low battery", now + "%", 0xFFFF453A);
            react(Face.LOW);
        }
    }

    private void ringer(int now) {
        if (ringer >= 0 && now != ringer) {
            say("Sound", now == AudioManager.RINGER_MODE_SILENT ? "Silent" : now == AudioManager.RINGER_MODE_VIBRATE ? "Vibrate" : "Ring",
                    now == AudioManager.RINGER_MODE_NORMAL ? 0xFFFFFFFF : 0xFFFF453A);
            react(now == AudioManager.RINGER_MODE_NORMAL ? Face.HELLO : Face.HUSH);
        }
        ringer = now;
    }

    private void quiet() {
        int now = getSystemService(NotificationManager.class).getCurrentInterruptionFilter();
        if (filter >= 0 && now != filter) {
            boolean on = now > NotificationManager.INTERRUPTION_FILTER_ALL;
            say("Do Not Disturb", on ? "On" : "Off", 0xFFB7A6FF);
            react(on ? Face.QUIET : Face.HELLO);
        }
        filter = now;
    }

    /** A short line in the pill. */
    void say(CharSequence what, CharSequence state, int color) {
        Card c = new Card(Card.NEWS);
        c.title = what;
        c.text = state;
        c.color = color;
        news(c);
    }

    void news(Card c) {
        if (view == null) return;
        if (c.kind == Card.MESSAGE && !getSharedPreferences("lumi", 0).getBoolean("popups", true)) return;
        view.news(c);
    }

    /** How a message made Lumi feel, if it did. Nothing when message pop-ups are off. */
    void feel(int mood) {
        if (mood != Face.NONE && getSharedPreferences("lumi", 0).getBoolean("popups", true)) react(mood);
    }

    void changed() {
        if (view != null) view.shape();
    }

    void ring() {
        if (view != null) view.open(Card.CALL);
        react(Face.CALL);
    }

    // The island's own timer
    void timer(long ms) {
        AlarmManager alarms = getSystemService(AlarmManager.class);
        alarms.cancel(timesUp);
        timerLeft = 0;
        timerEnd = ms <= 0 ? 0 : System.currentTimeMillis() + ms;
        if (ms > 0) alarms.setExact(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + ms, "lumi timer", timesUp, main);
        changed();
    }

    void pause() {
        if (timerLeft > 0) {
            timer(timerLeft);
        } else {
            long left = Math.max(1, timerEnd - System.currentTimeMillis());
            timer(0);
            timerLeft = left;
            changed();
        }
    }

    private void timesUp() {
        timerEnd = 0;
        Vibrator v = getSystemService(Vibrator.class);
        if (v != null) v.vibrate(VibrationEffect.createWaveform(new long[]{0, 400, 200, 400, 200, 600}, -1));
        changed();
        say("Timer", "Time's up", 0xFFFF9F0A);
        react(Face.PARTY);
    }

    void light() {
        if (torchId == null) return;
        try {
            getSystemService(CameraManager.class).setTorchMode(torchId, !torch);
        } catch (CameraAccessException busy) {
            say("Torch", "Camera in use", 0xFFFF453A);
        }
    }

    void camera() {
        try {
            startActivity(new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (RuntimeException none) {
            say("Camera", "Not found", 0xFFFF453A);
        }
    }

    /** After the island has tucked itself away, so it is not in the picture. */
    void screenshot() {
        if (Build.VERSION.SDK_INT >= 28) main.postDelayed(() -> {
            performGlobalAction(GLOBAL_ACTION_TAKE_SCREENSHOT);
            main.postDelayed(() -> react(Face.WINK), 700);
        }, 450);
    }

    void lock() {
        if (Build.VERSION.SDK_INT >= 28) performGlobalAction(GLOBAL_ACTION_LOCK_SCREEN);
    }

    void notices() {
        performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS);
    }

    @Override
    protected void onServiceConnected() {
        on = this;
        windows = getSystemService(WindowManager.class);
        sessions = getSystemService(MediaSessionManager.class);
        view = new IslandView(this);
        place = new WindowManager.LayoutParams(1, 1, WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                        | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
                PixelFormat.TRANSLUCENT);
        place.gravity = Gravity.TOP | Gravity.LEFT;
        if (Build.VERSION.SDK_INT >= 28) {
            place.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        windows.addView(view, place);
        measure();
        IntentFilter f = new IntentFilter(Intent.ACTION_SCREEN_ON);
        f.addAction(Intent.ACTION_SCREEN_OFF);
        f.addAction(Intent.ACTION_USER_PRESENT);
        f.addAction(Intent.ACTION_POWER_CONNECTED);
        f.addAction(Intent.ACTION_POWER_DISCONNECTED);
        f.addAction("android.media.VOLUME_CHANGED_ACTION");
        f.addAction(Intent.ACTION_AIRPLANE_MODE_CHANGED);
        f.addAction(Intent.ACTION_BATTERY_CHANGED);
        f.addAction(AudioManager.RINGER_MODE_CHANGED_ACTION);
        f.addAction(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED);
        started = SystemClock.elapsedRealtime();
        ringer = getSystemService(AudioManager.class).getRingerMode();
        filter = getSystemService(NotificationManager.class).getCurrentInterruptionFilter();
        registerReceiver(phone, f);
        getSystemService(AudioManager.class).registerAudioDeviceCallback(ears, main);
        CameraManager cameras = getSystemService(CameraManager.class);
        try {
            for (String id : cameras.getCameraIdList()) {
                if (Boolean.TRUE.equals(cameras.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE))) {
                    torchId = id;
                    break;
                }
            }
        } catch (CameraAccessException none) {
            // no torch button then
        }
        cameras.registerTorchCallback(lamp, main);
        feel(true);
        getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(net, main);
        watch();
        show();
    }

    /** Where the camera is, so the pill can sit around it. */
    @SuppressWarnings("deprecation")
    private void measure() {
        Display display = getSystemService(DisplayManager.class).getDisplay(Display.DEFAULT_DISPLAY);
        Point size = new Point();
        display.getRealSize(size);
        Rect hole = null;
        if (Build.VERSION.SDK_INT >= 29) {
            DisplayCutout cut = display.getCutout();
            if (cut != null && !cut.getBoundingRectTop().isEmpty()) hole = cut.getBoundingRectTop();
        }
        view.screen(size.x, hole);
    }

    /** The window is only as big as the island, so the rest of the screen stays yours. */
    void window(int x, int y, int width, int height) {
        if (place.x == x && place.y == y && place.width == width && place.height == height) return;
        place.x = x;
        place.y = y;
        place.width = width;
        place.height = height;
        windows.updateViewLayout(view, place);
    }

    /** Away on the lock screen and when the phone is sideways, for films and games. */
    private void show() {
        boolean away = getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE
                || getSystemService(KeyguardManager.class).isKeyguardLocked();
        view.away(away);
    }

    /** Starts following music, once the phone allows it (Media.java). */
    void watch() {
        if (watching) return;
        try {
            ComponentName me = new ComponentName(this, Media.class);
            sessions.addOnActiveSessionsChangedListener(changed, me, main);
            watching = true;
            follow(sessions.getActiveSessions(me));
        } catch (SecurityException notAllowedYet) {
            // Lumi still sits in the pill; music appears once notification access is on
        }
    }

    private void follow(List<MediaController> now) {
        for (MediaController c : players) c.unregisterCallback(heard);
        players.clear();
        if (now != null) players.addAll(now);
        for (MediaController c : players) c.registerCallback(heard, main);
        pick();
    }

    /** Whatever is playing, or else whatever was. */
    private void pick() {
        MediaController best = null;
        for (MediaController c : players) {
            if (playing(c)) {
                best = c;
                break;
            }
        }
        if (best == null) {
            for (MediaController c : players) {
                if (c.getMetadata() == null) continue;
                if (best == null || (player != null && c.getSessionToken().equals(player.getSessionToken()))) best = c;
            }
        }
        player = best;
        view.music();
        if (playing(best) != sang) {
            sang = !sang;
            if (sang) react(Face.SING);
        }
    }

    static boolean playing(MediaController c) {
        PlaybackState s = c == null ? null : c.getPlaybackState();
        return s != null && (s.getState() == PlaybackState.STATE_PLAYING || s.getState() == PlaybackState.STATE_BUFFERING);
    }

    /** The phone's own "where to play" panel, or the volume slider if it has none. */
    void output() {
        try {
            startActivity(new Intent("com.android.settings.panel.action.MEDIA_OUTPUT")
                    .putExtra("com.android.settings.panel.extra.PACKAGE_NAME", player == null ? "" : player.getPackageName())
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (RuntimeException none) {
            getSystemService(AudioManager.class).adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_SAME, AudioManager.FLAG_SHOW_UI);
        }
    }

    void goals() {
        startActivity(new Intent(this, GoalsActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /** A goal just written: Lumi shows it back. */
    void goal(String id) {
        main.postDelayed(() -> {
            if (view != null) view.goal(id);
        }, 900);
    }

    void openLumi() {
        startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (view == null) return;
        measure();
        show();
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        // none are asked for
    }

    @Override
    public void onInterrupt() {
    }

    @Override
    public boolean onUnbind(Intent i) {
        if (view != null) {
            unregisterReceiver(phone);
            feel(false);
            getSystemService(ConnectivityManager.class).unregisterNetworkCallback(net);
            main.removeCallbacks(lost);
            getSystemService(AudioManager.class).unregisterAudioDeviceCallback(ears);
            getSystemService(CameraManager.class).unregisterTorchCallback(lamp);
            timer(0);
            if (watching) sessions.removeOnActiveSessionsChangedListener(changed);
            watching = false;
            for (MediaController c : players) c.unregisterCallback(heard);
            players.clear();
            view.away(true);
            windows.removeView(view);
            view = null;
        }
        on = null;
        return false;
    }
}
