package com.drjeey.lumi;

import android.graphics.Bitmap;

import java.util.ArrayList;
import java.util.List;

/** One thing the island can show. */
class Card {
    // in order of importance: the first one there is gets the closed pill
    static final int CALL = 0, TIMER = 1, NAV = 2, MEDIA = 3, PROGRESS = 4, TOOLS = 5, GOAL = 6, CRYPTO = 7;
    // passing news, shown for a few seconds
    static final int MESSAGE = 8, CHARGE = 9, NEWS = 10;
    static final int SKINS = 11;  // picking what Lumi wears

    final int kind;
    String key;
    CharSequence title, text;
    int color = 0xFFFFFFFF;
    Bitmap icon;
    long when;                // a clock that runs: counting from this time, or down to it
    boolean clock, down, ringing;
    int progress, max;        // max 0 with busy set: working, no telling how far
    boolean busy;
    final List<Button> buttons = new ArrayList<>();
    Runnable open;

    Card(int kind) {
        this.kind = kind;
    }

    static class Button {
        final String label;
        final int color;
        final Runnable press;

        Button(String label, int color, Runnable press) {
            this.label = label;
            this.color = color;
            this.press = press;
        }
    }
}
