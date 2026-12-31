package com.drjeey.lumi;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;

/** The whole screen is Lumi's face. The page is assets/index.html, which opens room.html and pad.html; this class gives them the phone. */
public class MainActivity extends Activity {
    // A name reserved for pages inside an app, so it never leads to a real site.
    private static final String HOST = "appassets.androidplatform.net";
    private static final List<String> PAGES = Arrays.asList("/index.html", "/room.html", "/pad.html");
    private WebView web;
    private SharedPreferences store;
    private Link link;
    private boolean busy, night, charging, ready;
    private volatile boolean shown;  // also read from the page's thread
    private float top, bottom;

    private final BroadcastReceiver power = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            charging = i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0;
            screen();
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        store = getSharedPreferences("lumi", MODE_PRIVATE);
        link = new Link(this, (kind, data) -> web.evaluateJavascript(
                "window.lumiPc&&lumiPc(" + JSONObject.quote(kind) + "," + JSONObject.quote(data) + ")", null));
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.peach));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(v -> true);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);  // the room keeps its own save
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.addJavascriptInterface(new Phone(), "LumiPhone");
        web.setWebViewClient(new Local());
        web.setOnApplyWindowInsetsListener((v, in) -> {
            float d = getResources().getDisplayMetrics().density;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = in.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.systemBars());
                top = i.top / d;
                bottom = i.bottom / d;
            } else {
                top = in.getSystemWindowInsetTop() / d;
                bottom = in.getSystemWindowInsetBottom() / d;
            }
            insets();
            return in;
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
        if (b == null) offer(getIntent());
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        offer(i);
    }

    /** A pairing code from outside the app. Any web page could send one, so you decide. */
    private void offer(Intent i) {
        Uri code = i.getData();
        if (!Link.isCode(code)) return;
        String name = code.getQueryParameter("n");
        new AlertDialog.Builder(this)
                .setTitle("Pair with " + (name == null || name.isEmpty() ? "this PC" : name.substring(0, Math.min(40, name.length()))) + "?")
                .setMessage("Only say yes if you just scanned the code on your own PC.")
                .setPositiveButton("Pair", (d, w) -> pair(code))
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void pair(Uri code) {
        link.pair(code);
        connect();
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (result == RESULT_OK && data != null) pair(data.getData());
    }

    private void connect() {
        if (ready && shown) link.start();
    }

    private void insets() {
        web.evaluateJavascript("document.documentElement.style.setProperty('--st','" + top + "px');"
                + "document.documentElement.style.setProperty('--sb','" + bottom + "px')", null);
    }

    /** Awake while focusing or charging. At bedtime it dims and may switch off as usual. */
    private void screen() {
        if ((busy || charging) && !night) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.screenBrightness = night ? 0.05f : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
        getWindow().setAttributes(p);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (!has) return;
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        registerReceiver(power, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        FocusDone.clear(this);
        shown = true;
        connect();
    }

    @Override
    protected void onPause() {
        shown = false;
        link.stop();
        unregisterReceiver(power);
        web.onPause();
        super.onPause();
    }

    @Override
    public void onUserInteraction() {
        FocusDone.clear(this);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.lumiBack&&lumiBack())", closed -> {
            if (!"true".equals(closed)) moveTaskToBack(true);
        });
    }

    /** Serves the app's own pages and the 3D room from its assets and refuses everything else. */
    private class Local extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String page = r.getUrl().getPath();
            boolean ours = page != null && !page.contains("..") && (PAGES.contains(page) || page.startsWith("/room/"));
            if (HOST.equals(r.getUrl().getHost()) && ours) {
                try {
                    return new WebResourceResponse(page.endsWith(".js") ? "text/javascript" : "text/html", "utf-8", getAssets().open(page.substring(1)));
                } catch (IOException gone) {
                    // falls through to the empty answer
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return true;
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            if (ready) return;
            insets();
            ready = true;
            connect();
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }

    /** What the page may ask of the phone. Calls arrive on another thread. */
    private class Phone {
        @JavascriptInterface
        public String load() {
            return store.getString("state", "");
        }

        @JavascriptInterface
        public void save(String state) {
            store.edit().putString("state", state).apply();
        }

        @JavascriptInterface
        public void focus(double end, String made) {
            runOnUiThread(() -> {
                FocusDone.set(MainActivity.this, (long) end, made);
                if (end > 0 && Build.VERSION.SDK_INT >= 33 && !store.getBoolean("asked", false)
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    store.edit().putBoolean("asked", true).apply();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 0);
                }
            });
        }

        @JavascriptInterface
        public String pcName() {
            return link.pc();
        }

        @JavascriptInterface
        public void pc(String message) {
            link.send(message);
        }

        @JavascriptInterface
        public void pair() {
            runOnUiThread(() -> startActivityForResult(new Intent(MainActivity.this, Scan.class), 1));
        }

        @JavascriptInterface
        public void unpair() {
            runOnUiThread(link::forget);
        }

        @JavascriptInterface
        public void buzz(double ms, boolean hard) {
            Vibrator v = getSystemService(Vibrator.class);
            if (v == null || !v.hasVibrator() || !shown) return;
            int strength = v.hasAmplitudeControl() ? (hard ? 255 : 110) : VibrationEffect.DEFAULT_AMPLITUDE;
            v.vibrate(VibrationEffect.createOneShot((long) Math.max(1, Math.min(600, ms)), strength));
        }

        /** Sideways while the phone is a gamepad, then back to however it is held. */
        @JavascriptInterface
        public void turn(boolean wide) {
            runOnUiThread(() -> setRequestedOrientation(wide ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED));
        }

        @JavascriptInterface
        public void mood(boolean isBusy, boolean isNight) {
            runOnUiThread(() -> {
                busy = isBusy;
                night = isNight;
                screen();
            });
        }
    }
}
