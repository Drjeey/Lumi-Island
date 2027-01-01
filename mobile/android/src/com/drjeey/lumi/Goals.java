package com.drjeey.lumi;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Random;

/** The goals you wrote, kept on this phone. */
class Goals {
    static final long NO_DATE = Long.MIN_VALUE;
    static final int SOON = 7;  // days: this close, a goal counts as coming up

    static class Goal {
        String id, text;
        long due = NO_DATE, made;  // days since 1970
        boolean done;

        boolean dated() {
            return due != NO_DATE;
        }

        long left() {
            return due - today();
        }

        /** "3 days left", or nothing without a date. */
        String when() {
            if (!dated()) return "";
            long n = left();
            return n == 0 ? "Today" : n == 1 ? "Tomorrow" : n > 1 ? n + " days left" : n == -1 ? "Yesterday" : -n + " days ago";
        }

        String date() {
            return DateTimeFormatter.ofPattern("EEE d MMM", Locale.getDefault()).format(LocalDate.ofEpochDay(due));
        }

        /** How much of the time between writing it and its date has gone, 0 to 1. */
        float gone() {
            return due <= made ? 1 : Math.max(0, Math.min(1, (today() - made) / (float) (due - made)));
        }
    }

    private static String read;  // what `kept` was made from, so drawing doesn't parse it every frame
    private static List<Goal> kept = new ArrayList<>();

    static long today() {
        return LocalDate.now().toEpochDay();
    }

    private static SharedPreferences store(Context c) {
        return c.getSharedPreferences("lumi", 0);
    }

    static List<Goal> all(Context c) {
        String json = store(c).getString("goals", "[]");
        if (!json.equals(read)) {
            List<Goal> list = new ArrayList<>();
            try {
                JSONArray a = new JSONArray(json);
                for (int i = 0; i < a.length(); i++) {
                    JSONObject o = a.getJSONObject(i);
                    Goal g = new Goal();
                    g.id = o.getString("id");
                    g.text = o.getString("text");
                    g.due = o.optLong("due", NO_DATE);
                    g.made = o.optLong("made", today());
                    g.done = o.optBoolean("done");
                    list.add(g);
                }
            } catch (JSONException broken) {
                android.util.Log.w("Lumi", "goals", broken);
            }
            kept = list;
            read = json;
        }
        return kept;
    }

    private static void save(Context c, List<Goal> list) {
        JSONArray a = new JSONArray();
        try {
            for (Goal g : list) {
                JSONObject o = new JSONObject().put("id", g.id).put("text", g.text).put("made", g.made).put("done", g.done);
                if (g.dated()) o.put("due", g.due);
                a.put(o);
            }
        } catch (JSONException impossible) {
            return;
        }
        store(c).edit().putString("goals", a.toString()).apply();
        read = null;
    }

    static Goal add(Context c, String text, long due) {
        Goal g = new Goal();
        g.id = Long.toString(System.currentTimeMillis(), 36);
        g.text = text;
        g.due = due;
        g.made = today();
        List<Goal> list = new ArrayList<>(all(c));
        list.add(g);
        save(c, list);
        return g;
    }

    static void done(Context c, String id, boolean done) {
        List<Goal> list = new ArrayList<>(all(c));
        for (Goal g : list) if (g.id.equals(id)) g.done = done;
        save(c, list);
    }

    static void delete(Context c, String id) {
        List<Goal> list = new ArrayList<>(all(c));
        list.removeIf(g -> g.id.equals(id));
        save(c, list);
    }

    static Goal find(Context c, String id) {
        for (Goal g : all(c)) if (g.id.equals(id)) return g;
        return null;
    }

    /** Still to do: the nearest date first (past ones before that), then the ones without a date. */
    static List<Goal> open(Context c) {
        List<Goal> list = new ArrayList<>();
        for (Goal g : all(c)) if (!g.done) list.add(g);
        list.sort((a, b) -> Long.compare(a.dated() ? a.due : Long.MAX_VALUE, b.dated() ? b.due : Long.MAX_VALUE));
        return list;
    }

    private static boolean urgent(Goal g) {
        return g.dated() && g.left() <= SOON;
    }

    /** The one to bring up first thing: the nearest that is due this week or late. */
    static Goal soonest(Context c) {
        for (Goal g : open(c)) if (urgent(g) && g.left() >= 0) return g;
        for (Goal g : open(c)) if (urgent(g)) return g;
        return null;
    }

    /** One at random, with those coming up picked more often. */
    static Goal any(Context c, Random luck) {
        List<Goal> list = open(c), near = new ArrayList<>();
        for (Goal g : list) if (urgent(g)) near.add(g);
        if (!near.isEmpty() && luck.nextBoolean()) list = near;
        return list.isEmpty() ? null : list.get(luck.nextInt(list.size()));
    }
}
