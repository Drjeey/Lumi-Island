package com.drjeey.lumi;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;

/** Turning the island on takes two switches in the phone's settings. This screen leads to them. */
public class IslandSetup extends Activity {
    private Button island, music;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        int gap = (int) (24 * getResources().getDisplayMetrics().density);
        page.setPadding(gap, gap * 2, gap, gap);
        text(page, "Lumi's island", 28);
        text(page, "Lumi sits in a pill around your camera. Tap it to open it, and swipe sideways for more cards and quick controls.", 16);
        button(page, () -> open(new Intent(this, GoalsActivity.class))).setText("My goals");
        island = button(page, () -> open(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));
        text(page, "In the list, look under Installed apps and turn on Lumi's island. Android calls this accessibility "
                + "access. Lumi uses it only to draw over the top of the screen: it reads nothing on it.", 14);
        music = button(page, () -> open(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
        text(page, "With notification access Lumi can show your music, calls, directions, timers, downloads and new "
                + "messages. It reads them on this phone only: nothing is saved or sent anywhere.", 14);
        Switch popups = new Switch(this);
        popups.setText("Show new messages in the island");
        popups.setTextSize(16);
        popups.setChecked(getSharedPreferences("lumi", MODE_PRIVATE).getBoolean("popups", true));
        popups.setOnCheckedChangeListener((v, yes) -> getSharedPreferences("lumi", MODE_PRIVATE).edit().putBoolean("popups", yes).apply());
        page.addView(popups);
        text(page, "Turn it off if others can see your screen.", 14);
        text(page, "Switch greyed out, or \"Restricted setting\"? That happens to apps installed from a file. Open Lumi's "
                + "app info below, tap the three dots at the top, choose Allow restricted settings, then try again.", 14);
        button(page, () -> open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))))
                .setText("Open Lumi's app info");
        ScrollView scroll = new ScrollView(this);
        scroll.setFitsSystemWindows(true);
        scroll.addView(page);
        setContentView(scroll);
    }

    private void text(LinearLayout page, String s, int size) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(0xFF1C1C1E);
        t.setPadding(0, 0, 0, (int) (16 * getResources().getDisplayMetrics().density));
        page.addView(t);
    }

    private Button button(LinearLayout page, Runnable go) {
        Button b = new Button(this);
        b.setAllCaps(false);
        b.setOnClickListener(v -> go.run());
        page.addView(b);
        return b;
    }

    private void open(Intent i) {
        try {
            startActivity(i);
        } catch (RuntimeException missing) {
            startActivity(new Intent(Settings.ACTION_SETTINGS));
        }
    }

    private boolean allowed(String list, Class<?> service) {
        String on = Settings.Secure.getString(getContentResolver(), list);
        if (on == null) return false;
        ComponentName mine = new ComponentName(this, service);
        for (String one : on.split(":")) {
            if (mine.equals(ComponentName.unflattenFromString(one))) return true;
        }
        return false;
    }

    @Override
    protected void onResume() {
        super.onResume();
        island.setText(allowed(Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, Island.class) ? "1. The island is on ✓" : "1. Turn on the island");
        music.setText(allowed("enabled_notification_listeners", Media.class) ? "2. Notification access is on ✓" : "2. Let Lumi show music, calls and more");
    }
}
