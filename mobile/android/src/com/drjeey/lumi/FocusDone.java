package com.drjeey.lumi;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Rings once when a focus session ends, even if Lumi is closed or the phone is asleep. */
public class FocusDone extends BroadcastReceiver {
    static final int NOTE = 1;
    private static final String CHANNEL = "focus";

    /** end is the time in ms, or 0 to cancel. */
    static void set(Context c, long end, String made) {
        c.getSharedPreferences("lumi", Context.MODE_PRIVATE).edit().putLong("focusEnd", end).apply();  // the island counts it down
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getBroadcast(c, 0,
                new Intent(c, FocusDone.class).putExtra("made", made),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (end <= System.currentTimeMillis()) {
            alarms.cancel(ring);
            return;
        }
        try {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, ring);
        } catch (SecurityException notExact) {
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, ring);
        }
    }

    static void clear(Context c) {
        c.getSystemService(NotificationManager.class).cancel(NOTE);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        NotificationManager notes = c.getSystemService(NotificationManager.class);
        notes.createNotificationChannel(new NotificationChannel(CHANNEL, "Focus finished", NotificationManager.IMPORTANCE_HIGH));
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        String made = i.getStringExtra("made");
        notes.notify(NOTE, new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.ic_note)
                .setColor(0xFFE58A60)
                .setContentTitle("We did it!")
                .setContentText("Lumi made " + (made == null ? "something" : made) + ".")
                .setContentIntent(open)
                .setAutoCancel(true)
                .build());
    }
}
