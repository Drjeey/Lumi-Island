package com.drjeey.lumi;

import android.app.ActivityOptions;
import android.app.Notification;
import android.app.PendingIntent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Notification access. Android needs it to say what music is playing, and it is how the island learns of calls,
 * directions, timers, downloads and new messages. What it reads stays in memory on the phone: nothing is saved
 * or sent anywhere.
 */
public class Media extends NotificationListenerService {
    /** What is going on right now, by notification key. */
    static final Map<String, Card> live = new LinkedHashMap<>();

    @Override
    public void onListenerConnected() {
        live.clear();
        StatusBarNotification[] now = getActiveNotifications();
        if (now != null) for (StatusBarNotification s : now) read(s, false);
        if (Island.on != null) {
            Island.on.watch();
            Island.on.changed();
        }
    }

    @Override
    public void onListenerDisconnected() {
        live.clear();
        if (Island.on != null) Island.on.changed();
    }

    @Override
    public void onNotificationPosted(StatusBarNotification s) {
        read(s, true);
    }

    @Override
    public void onNotificationRemoved(StatusBarNotification s) {
        if (live.remove(s.getKey()) != null && Island.on != null) Island.on.changed();
    }

    private void read(StatusBarNotification s, boolean fresh) {
        if (s.getPackageName().equals(getPackageName())) return;
        Notification n = s.getNotification();
        Bundle x = n.extras;
        CharSequence title = x.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence text = x.getCharSequence(Notification.EXTRA_TEXT);
        String template = x.getString(Notification.EXTRA_TEMPLATE, "");
        boolean ongoing = (n.flags & Notification.FLAG_ONGOING_EVENT) != 0;
        int max = x.getInt(Notification.EXTRA_PROGRESS_MAX);
        boolean busy = x.getBoolean(Notification.EXTRA_PROGRESS_INDETERMINATE);
        boolean clock = x.getBoolean(Notification.EXTRA_SHOW_CHRONOMETER);
        if (template.contains("MediaStyle")) return;

        Card c;
        if (Notification.CATEGORY_CALL.equals(n.category) || template.contains("CallStyle")) {
            c = new Card(Card.CALL);
            c.color = 0xFF34C759;
            PendingIntent answer = pending(x, Notification.EXTRA_ANSWER_INTENT);
            PendingIntent decline = pending(x, Notification.EXTRA_DECLINE_INTENT);
            PendingIntent end = pending(x, Notification.EXTRA_HANG_UP_INTENT);
            c.ringing = answer != null || n.fullScreenIntent != null;
            if (decline != null) c.buttons.add(button("Decline", 0xFFFF453A, decline));
            if (end != null) c.buttons.add(button("End", 0xFFFF453A, end));
            if (answer != null) c.buttons.add(button("Answer", 0xFF34C759, answer));
            if (c.buttons.isEmpty()) actions(c, n);
            // Phone apps that draw their own buttons: one that says Answer means it is ringing
            for (Card.Button b : c.buttons) c.ringing |= b.label.toLowerCase().contains("answer");
            c.clock = !c.ringing;
            c.when = n.when;
        } else if (Notification.CATEGORY_NAVIGATION.equals(n.category) && ongoing) {
            c = new Card(Card.NAV);
            c.color = 0xFF64D2FF;
            actions(c, n);
        } else if (ongoing && (clock || Notification.CATEGORY_STOPWATCH.equals(n.category))) {
            c = new Card(Card.TIMER);
            c.color = 0xFFFF9F0A;
            c.clock = true;
            c.down = Build.VERSION.SDK_INT >= 24 && x.getBoolean(Notification.EXTRA_CHRONOMETER_COUNT_DOWN);
            c.when = n.when;
            actions(c, n);
        } else if (max > 0 || busy) {
            c = new Card(Card.PROGRESS);
            c.color = 0xFF0A84FF;
            c.max = max;
            c.busy = busy;
            c.progress = x.getInt(Notification.EXTRA_PROGRESS);
            if (!busy && c.progress >= max) c = null;  // finished
            if (c != null) actions(c, n);
        } else {
            c = null;
            if (fresh && !ongoing && worthShowing(s, n) && Island.on != null) {
                Card m = new Card(Card.MESSAGE);
                m.key = s.getKey();
                m.title = title;
                m.text = text;
                m.icon = picture(n);
                m.open = opener(n.contentIntent);
                if (title != null) Island.on.news(m);
                if (title != null) Island.on.feel(mood(n, text));
            }
        }
        if (c == null) {
            // a download that got to the end is worth a little hop
            Card was = live.get(s.getKey());
            if (was != null && was.kind == Card.PROGRESS && max > 0 && x.getInt(Notification.EXTRA_PROGRESS) >= max
                    && Island.on != null) Island.on.react(Face.DONE);
            if (live.remove(s.getKey()) != null && Island.on != null) Island.on.changed();
            return;
        }
        c.key = s.getKey();
        c.title = title != null ? title : appName(s.getPackageName());
        c.text = text != null ? text : appName(s.getPackageName());
        c.icon = picture(n);
        c.open = opener(n.contentIntent);
        boolean arrived = fresh && !live.containsKey(c.key);
        live.put(c.key, c);
        if (Island.on != null) {
            Island.on.changed();
            if (arrived && c.kind == Card.CALL && c.ringing) Island.on.ring();
        }
    }

    /** A message can move Lumi: a heart, a joke, sad or happy news. Only the words shown are looked at, and not kept. */
    private static int mood(Notification n, CharSequence text) {
        if ("missed_call".equals(n.category)) return Face.SAD;
        String s = text == null ? "" : text.toString().toLowerCase();
        if (s.matches("(?s).*(\\u2764|\\x{1F60D}|\\x{1F618}|\\x{1F970}|love you|miss you).*")) return Face.LOVE;
        if (s.matches("(?s).*(\\x{1F602}|\\x{1F923}|\\bhaha|\\blol\\b).*")) return Face.LAUGH;
        if (s.matches("(?s).*(\\x{1F622}|\\x{1F62D}|bad news|passed away).*")) return Face.SAD;
        if (s.matches("(?s).*(\\x{1F389}|\\x{1F973}|congratulations|congrats|happy birthday|happy new year).*")) return Face.PARTY;
        return Face.NONE;
    }

    /** Only what would have popped up anyway: not silent, not held back by Do Not Disturb, not marked secret. */
    private boolean worthShowing(StatusBarNotification s, Notification n) {
        if ((n.flags & (Notification.FLAG_GROUP_SUMMARY | Notification.FLAG_ONLY_ALERT_ONCE)) != 0) return false;
        if (n.visibility == Notification.VISIBILITY_SECRET) return false;
        Ranking r = new Ranking();
        if (!getCurrentRanking().getRanking(s.getKey(), r)) return false;
        return r.matchesInterruptionFilter() && (Build.VERSION.SDK_INT < 26 || r.getImportance() >= 3);
    }

    private static PendingIntent pending(Bundle x, String name) {
        return x.getParcelable(name);
    }

    private static void actions(Card c, Notification n) {
        if (n.actions == null) return;
        for (Notification.Action a : n.actions) {
            if (c.buttons.size() == 3) break;
            if (a.actionIntent == null || a.title == null || a.getRemoteInputs() != null) continue;
            String label = a.title.toString();
            String low = label.toLowerCase();
            int color = low.contains("answer") || low.contains("accept") ? 0xFF34C759
                    : low.contains("decline") || low.contains("hang") || low.contains("end") || low.contains("cancel") ? 0xFFFF453A
                    : 0xFF3A3A40;
            c.buttons.add(button(label, color, a.actionIntent));
        }
    }

    private static Card.Button button(String label, int color, PendingIntent p) {
        return new Card.Button(label, color, opener(p));
    }

    @SuppressWarnings("deprecation")
    private static Runnable opener(PendingIntent p) {
        if (p == null) return null;
        return () -> {
            try {
                Bundle how = null;
                if (Build.VERSION.SDK_INT >= 34) {
                    how = ActivityOptions.makeBasic()
                            .setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED).toBundle();
                }
                p.send(null, 0, null, null, null, null, how);
            } catch (PendingIntent.CanceledException gone) {
                // the app has moved on
            }
        };
    }

    /** The sender's picture or the direction arrow, or else the app's icon. */
    private Bitmap picture(Notification n) {
        Icon large = n.getLargeIcon();
        Drawable d = large != null ? large.loadDrawable(this) : null;
        if (d == null && n.getSmallIcon() != null) d = n.getSmallIcon().loadDrawable(this);
        if (d == null) return null;
        Bitmap b = Bitmap.createBitmap(128, 128, Bitmap.Config.ARGB_8888);
        d.setBounds(0, 0, 128, 128);
        if (large == null) d.setTint(0xFFFFFFFF);
        d.draw(new Canvas(b));
        return b;
    }

    private CharSequence appName(String pkg) {
        try {
            PackageManager p = getPackageManager();
            return p.getApplicationLabel(p.getApplicationInfo(pkg, 0));
        } catch (PackageManager.NameNotFoundException unknown) {
            return "";
        }
    }
}
