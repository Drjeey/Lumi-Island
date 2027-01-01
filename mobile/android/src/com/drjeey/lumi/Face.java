package com.drjeey.lumi;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.os.SystemClock;

/** Lumi's face, and how it reacts to what the phone does. */
class Face {
    static final int NONE = 0, HELLO = 1, PLUG = 2, UNPLUG = 3, LOW = 4, SURPRISE = 5, CALL = 6, PARTY = 7, DONE = 8,
            DIZZY = 9, TORCH = 10, WINK = 11, QUIET = 12, EARS = 13, LOUD = 14, HUSH = 15, LOVE = 16,
            LAUGH = 17, GRUMPY = 18, SAD = 19, YAWN = 20, PEEK = 21, SNEEZE = 22, COOL = 23, SING = 24, CONFUSED = 25, STARS = 26;
    private static final int INK = 0xFF1C1C1E, CHEEK = 0xFFFF9FAE;

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private int mood;
    private long from, until;
    private boolean popping;
    float lookX, lookY;     // where the finger is, from -1 to 1
    Skins.Skin skin;        // what Lumi is wearing

    /** Lumi looking straight out in any skin, for the picker. */
    void portrait(Canvas c, Skins.Skin as, float x, float y, float r) {
        Skins.draw(c, as, x, y, r, true, CHEEK, 140);
        fill(INK, 255);
        for (int s = -1; s <= 1; s += 2) {
            float ex = x + s * r * 0.34f, ey = y - r * 0.1f, round = as.id.equals("pixel") ? 0 : r * 0.12f;
            c.drawRoundRect(ex - r * 0.12f, ey - r * 0.21f, ex + r * 0.12f, ey + r * 0.21f, round, round, paint);
        }
    }

    void react(int what) {
        react(what, true);
    }

    /** pop false is for Lumi's own little fidgets, which stay inside the pill. */
    void react(int what, boolean pop) {
        popping = pop;
        long now = SystemClock.elapsedRealtime();
        mood = what;
        from = now;
        until = now + (what == DIZZY || what == PARTY || what == LOVE || what == YAWN || what == SING ? 2600 : 1800);
    }

    void calm() {
        mood = NONE;
        until = 0;
    }

    boolean reacting() {
        return mood != NONE && SystemClock.elapsedRealtime() < until;
    }

    long left() {
        return Math.max(0, until - SystemClock.elapsedRealtime());
    }

    /** How far Lumi has popped out of the pill, 0 to 1, with a little overshoot on the way. */
    float swell() {
        if (!reacting() || !popping) return 0;
        long now = SystemClock.elapsedRealtime();
        float in = Math.min(1, (now - from) / 260f), out = Math.min(1, (until - now) / 220f);
        float spring = 1 + 2.2f * (float) Math.pow(in - 1, 3) + 1.2f * (float) Math.pow(in - 1, 2);
        return Math.max(0, spring * out);
    }

    /** music and focus are how things are; a reaction goes over the top of them for a moment. */
    void draw(Canvas c, float x, float y, float r, boolean music, boolean focus, boolean night) {
        long now = SystemClock.elapsedRealtime();
        int m = reacting() ? mood : NONE;
        float t = (now - from) / 1000f;
        float dx = 0, dy = 0, turn = 0, sx = 1, sy = 1;
        if (m == HELLO || m == DONE || m == PARTY || m == PLUG) {
            float hop = (float) Math.abs(Math.sin(t * 7)) * Math.max(0, 1 - t / 1.4f);
            dy = -hop * r * 0.35f;
            sy = 1 + hop * 0.12f;
            sx = 1 - hop * 0.08f;
        } else if (m == CALL) {
            turn = (float) Math.sin(t * 30) * 12;
        } else if (m == DIZZY) {
            turn = (float) Math.sin(t * 9) * 16;
            dx = (float) Math.cos(t * 9) * r * 0.15f;
        } else if (m == SURPRISE) {
            float pop = Math.max(0, 1 - t * 2.5f);
            sx = sy = 1 + pop * 0.25f;
        } else if (m == LOUD) {
            dx = (float) Math.sin(t * 45) * r * 0.1f;
        } else if (m == LAUGH) {
            dy = (float) Math.abs(Math.sin(t * 16)) * -r * 0.14f;
            turn = (float) Math.sin(t * 8) * 7;
        } else if (m == GRUMPY) {
            dx = (float) Math.sin(t * 24) * r * 0.08f * Math.max(0, 1 - t);
        } else if (m == SAD) {
            dy = Math.min(1, t * 2) * r * 0.16f;
        } else if (m == YAWN) {
            float stretch = (float) Math.sin(Math.min(1, t / 2.2f) * Math.PI);
            sy = 1 + stretch * 0.16f;
            sx = 1 - stretch * 0.07f;
        } else if (m == SNEEZE) {
            if (t < 0.8f) {
                dy = -t * r * 0.2f;
            } else {
                dy = Math.max(0, 1.3f - t) * r * 0.5f;
                sy = 1 - Math.max(0, 1.1f - t) * 0.6f;
            }
        } else if (m == CONFUSED) {
            turn = Math.min(1, t * 3) * 14;
        } else if (m == SING) {
            turn = (float) Math.sin(t * 6) * 11;
        } else if (m == LOVE) {
            sx = 1 + (float) Math.sin(t * 8) * 0.06f;
            sy = 2 - sx;
        } else if (m == LOW || m == UNPLUG) {
            dy = Math.min(1, t * 3) * r * 0.12f;
            sy = 0.94f;
        } else if (music) {
            turn = (float) Math.sin(now / 320.0) * 8;
        }

        c.save();
        c.translate(dx, dy);
        c.rotate(turn, x, y);
        c.scale(sx, sy, x, y);
        if (m == TORCH) {
            fill(0xFFFFD60A, 70);
            c.drawCircle(x, y, r * 1.35f, paint);
        }
        Skins.draw(c, skin, x, y, r, true, m == GRUMPY ? 0xFFFF453A : CHEEK,
                m == LOVE || m == HELLO || m == PLUG || m == LAUGH || m == GRUMPY ? 235 : 140);

        boolean blink = m == NONE && now % 4200 > 4000;
        for (int s = -1; s <= 1; s += 2) {
            float ex = x + s * r * 0.34f + lookX * r * 0.1f, ey = y - r * 0.1f + lookY * r * 0.08f;
            if (m == PEEK) {
                ex += (float) Math.sin(t * 3.6) * r * 0.2f;            // looking left, then right
            } else if (m == CONFUSED && s > 0) {
                ey -= r * 0.1f;
            }
            if (m == LAUGH || (m == SNEEZE && t > 0.45f)) {
                chevron(c, ex, ey, r * 0.15f, -s, r);
            } else if (m == STARS) {
                spark(c, ex, ey, r * 0.27f, INK, 255);
            } else if (m == COOL) {
                continue;                                              // behind the glasses
            } else if (m == DIZZY) {
                spiral(c, ex, ey, r * 0.19f, t * 8 * s);
            } else if (m == LOVE) {
                heart(c, ex, ey, r * 0.2f, 0xFFFF3B6B, 255);
            } else if (m == HELLO || m == PLUG || m == DONE || m == PARTY || m == EARS || (music && m == NONE)
                    || (m == WINK && s > 0)) {
                curve(c, ex, ey + r * 0.09f, r * 0.17f, 200, r);        // happy arcs
            } else if (m == QUIET || m == HUSH || m == YAWN || m == SING || (night && m == NONE && !focus)) {
                curve(c, ex, ey - r * 0.09f, r * 0.17f, 20, r);         // closed lids
            } else if (m == SURPRISE || m == CALL || m == LOUD) {
                fill(INK, 255);
                c.drawCircle(ex, ey, r * 0.19f, paint);
                fill(0xFFFFFFFF, 255);
                c.drawCircle(ex + r * 0.06f, ey - r * 0.07f, r * 0.06f, paint);
            } else {
                if (m == GRUMPY || m == SAD) {                         // brows: down in the middle, or up
                    paint.setStyle(Paint.Style.STROKE);
                    paint.setStrokeCap(Paint.Cap.ROUND);
                    paint.setStrokeWidth(r * 0.1f);
                    paint.setColor(INK);
                    float tilt = (m == GRUMPY ? s : -s) * r * 0.09f;
                    c.drawLine(ex - r * 0.17f, ey - r * 0.29f + tilt, ex + r * 0.17f, ey - r * 0.29f - tilt, paint);
                }
                float h = blink ? r * 0.04f : m == TORCH ? r * 0.06f : m == LOW || m == UNPLUG || focus ? r * 0.11f : r * 0.21f;
                fill(INK, 255);
                float round = skin.id.equals("pixel") ? 0 : r * 0.12f;
                c.drawRoundRect(ex - r * 0.12f, ey - h, ex + r * 0.12f, ey + h, round, round, paint);
            }
        }

        if (m == COOL) {
            float drop = Math.max(0, 1 - t * 2.5f) * r * 0.7f;          // the glasses slide down into place
            fill(0xFF101014, 255);
            c.drawRoundRect(x - r * 0.68f, y - r * 0.3f - drop, x - r * 0.06f, y + r * 0.1f - drop, r * 0.16f, r * 0.16f, paint);
            c.drawRoundRect(x + r * 0.06f, y - r * 0.3f - drop, x + r * 0.68f, y + r * 0.1f - drop, r * 0.16f, r * 0.16f, paint);
            c.drawRect(x - r * 0.1f, y - r * 0.25f - drop, x + r * 0.1f, y - r * 0.15f - drop, paint);
        }

        // mouth
        fill(INK, 255);
        if (m == YAWN) {
            float wide = (float) Math.sin(Math.min(1, t / 2.2f) * Math.PI);
            c.drawOval(x - r * 0.18f * wide, y + r * 0.34f - r * 0.24f * wide, x + r * 0.18f * wide, y + r * 0.34f + r * 0.26f * wide, paint);
        } else if (m == LAUGH || m == STARS) {
            c.drawArc(x - r * 0.28f, y + r * 0.02f, x + r * 0.28f, y + r * 0.6f, 0, 180, true, paint);
        } else if (m == SING) {
            float o = r * (0.09f + 0.09f * (float) Math.abs(Math.sin(t * 9)));
            c.drawOval(x - r * 0.11f, y + r * 0.34f - o, x + r * 0.11f, y + r * 0.34f + o, paint);
        } else if (m == GRUMPY || m == SAD) {
            curve(c, x, y + r * 0.46f, r * 0.16f, 200, r);
        } else if (m == COOL || m == PEEK) {
            curve(c, x, y + r * 0.2f, r * 0.18f, 20, r);
        } else if (m == CONFUSED) {
            c.drawRoundRect(x - r * 0.14f, y + r * 0.32f, x + r * 0.14f, y + r * 0.4f, r * 0.04f, r * 0.04f, paint);
        } else if (m == SURPRISE || m == CALL || m == LOUD || m == UNPLUG) {
            c.drawOval(x - r * 0.11f, y + r * 0.22f, x + r * 0.11f, y + r * 0.5f, paint);
        } else if (m == PARTY || m == DONE || m == PLUG || m == HELLO || m == LOVE) {
            c.drawArc(x - r * 0.2f, y + r * 0.08f, x + r * 0.2f, y + r * 0.48f, 0, 180, true, paint);
        } else if (m == DIZZY || m == LOW) {
            curve(c, x, y + r * 0.46f, r * 0.16f, 200, r);
        }

        if (m == EARS) {
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeWidth(r * 0.16f);
            paint.setColor(0xFF64D2FF);
            c.drawArc(x - r * 1.05f, y - r * 1.15f, x + r * 1.05f, y + r * 0.95f, 190, 160, false, paint);
            fill(0xFF64D2FF, 255);
            for (int s = -1; s <= 1; s += 2) {
                c.drawRoundRect(x + s * r - r * 0.18f, y - r * 0.3f, x + s * r + r * 0.18f, y + r * 0.3f, r * 0.15f, r * 0.15f, paint);
            }
        }
        if (m == SAD && t > 0.4f) drop(c, x - r * 0.4f, y + r * 0.1f + ((t - 0.4f) % 0.8f) * r * 0.7f, r * 0.13f, 230);
        c.restore();
        if (m != NONE) around(c, m, x, y, r, t);
    }

    /** The bits that float about Lumi: bolts, hearts, notes, confetti, z's. */
    private void around(Canvas c, int m, float x, float y, float r, float t) {
        for (int i = 0; i < 6; i++) {
            float p = (t * 0.8f + i * 0.17f) % 1;               // each bit's own journey, 0 to 1
            int a = (int) (255 * Math.min(1, (1 - p) * 2.5f));
            float side = i % 2 == 0 ? -1 : 1;
            float px = x + side * r * (1.35f + p * 0.9f + (i % 3) * 0.2f);
            float py = y + r * (0.7f - p * 1.6f);
            if (m == PLUG) bolt(c, px, py, r * 0.28f, 0xFF30D158, a);
            else if (m == LOVE) heart(c, px, py, r * 0.22f, 0xFFFF5C8A, a);
            else if (m == EARS || m == LOUD) note(c, px, py, r * 0.2f, 0xFFB7A6FF, a);
            else if (m == PARTY) {
                int[] colors = {0xFFFF453A, 0xFFFFD60A, 0xFF30D158, 0xFF64D2FF, 0xFFB7A6FF, 0xFFFF9F0A};
                c.save();
                c.rotate(p * 360 + i * 60, px, y - r * 0.8f + p * r * 1.8f);
                fill(colors[i], a);
                c.drawRect(px - r * 0.14f, y - r * 0.87f + p * r * 1.8f, px + r * 0.14f, y - r * 0.73f + p * r * 1.8f, paint);
                c.restore();
            } else if (m == DONE || m == HELLO) {
                if (i < 4) spark(c, px, py, r * 0.22f * (1 - p * 0.5f), 0xFFFFD60A, a);
            } else if (m == DIZZY) {
                if (i < 3) spark(c, x + (float) Math.cos(t * 6 + i * 2.1) * r * 1.2f, y - r * 0.9f + (float) Math.sin(t * 6 + i * 2.1) * r * 0.3f,
                        r * 0.2f, 0xFFFFD60A, 255);
            } else if (m == QUIET) {
                if (i < 3) letter(c, "z", x + r * (1.1f + p), y - r * (p * 1.1f - 0.2f), r * (0.35f + p * 0.35f), 0xFFB7A6FF, a);
            } else if (m == HUSH) {
                if (i == 1) letter(c, "shh", x + r * 1.9f, y + r * 0.2f, r * 0.6f, 0xFFFF453A, 255);
            } else if (m == SURPRISE || m == CALL) {
                if (i == 1) letter(c, "!", x + r * 1.45f, y - r * 0.2f, r * 1.1f, m == CALL ? 0xFF30D158 : 0xFFFFD60A, 255);
            } else if (m == LAUGH) {
                if (i < 2) letter(c, "ha", px, py, r * 0.55f, 0xFFFFD60A, a);
            } else if (m == SING) {
                if (i < 4) note(c, px, py, r * 0.2f, 0xFFFF9FAE, a);
            } else if (m == STARS) {
                spark(c, px, py, r * 0.3f * (1 - p * 0.5f), 0xFFFFD60A, a);
            } else if (m == GRUMPY) {
                if (i == 1) spark(c, x + r * 1.1f, y - r * 0.8f, r * 0.35f, 0xFFFF453A, 255);
            } else if (m == CONFUSED) {
                if (i == 1) letter(c, "?", x + r * 1.45f, y - r * 0.2f, r * 1.1f, 0xFF64D2FF, 255);
            } else if (m == YAWN) {
                if (i < 2) letter(c, "z", x + r * (1.1f + p), y - r * (p - 0.2f), r * (0.3f + p * 0.3f), 0xFFB7A6FF, a);
            } else if (m == SNEEZE) {
                if (t > 0.8f && i < 5) {
                    fill(0xFF64D2FF, (int) (255 * Math.max(0, 1.6f - t)));
                    c.drawCircle(x + (i - 2) * r * 0.45f * (1 + t - 0.8f), y + r * (0.7f + (t - 0.8f)), r * 0.09f, paint);
                }
            } else if (m == LOW) {
                if (i == 1) drop(c, x + r * 0.95f, y - r * 0.6f + p * r, r * 0.2f, a);
            } else if (m == WINK) {
                if (i == 1) spark(c, x + r * 1.4f, y - r * 0.5f, r * 0.4f * Math.max(0, 1 - t), 0xFFFFFFFF, 255);
            }
        }
    }

    private void fill(int color, int alpha) {
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(color);
        paint.setAlpha(alpha);
    }

    private void chevron(Canvas c, float x, float y, float w, int way, float r) {
        path.reset();
        path.moveTo(x - way * w, y - w * 0.8f);
        path.lineTo(x + way * w, y);
        path.lineTo(x - way * w, y + w * 0.8f);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeWidth(r * 0.12f);
        paint.setColor(INK);
        c.drawPath(path, paint);
    }

    private void curve(Canvas c, float x, float y, float w, int start, float r) {
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeWidth(r * 0.13f);
        paint.setColor(INK);
        c.drawArc(x - w, y - w, x + w, y + w, start, 140, false, paint);
    }

    private void spiral(Canvas c, float x, float y, float r, float turn) {
        path.reset();
        for (int i = 0; i <= 28; i++) {
            float a = turn + i * 0.45f, d = r * i / 28;
            float px = x + (float) Math.cos(a) * d, py = y + (float) Math.sin(a) * d;
            if (i == 0) path.moveTo(px, py);
            else path.lineTo(px, py);
        }
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(r * 0.3f);
        paint.setColor(INK);
        c.drawPath(path, paint);
    }

    private void heart(Canvas c, float x, float y, float r, int color, int alpha) {
        path.reset();
        path.moveTo(x, y + r);
        path.cubicTo(x - r * 1.8f, y - r * 0.2f, x - r * 0.6f, y - r * 1.4f, x, y - r * 0.4f);
        path.cubicTo(x + r * 0.6f, y - r * 1.4f, x + r * 1.8f, y - r * 0.2f, x, y + r);
        fill(color, alpha);
        c.drawPath(path, paint);
    }

    private void bolt(Canvas c, float x, float y, float r, int color, int alpha) {
        path.reset();
        path.moveTo(x + r * 0.3f, y - r);
        path.lineTo(x - r * 0.6f, y + r * 0.15f);
        path.lineTo(x, y + r * 0.15f);
        path.lineTo(x - r * 0.3f, y + r);
        path.lineTo(x + r * 0.6f, y - r * 0.15f);
        path.lineTo(x, y - r * 0.15f);
        path.close();
        fill(color, alpha);
        c.drawPath(path, paint);
    }

    private void spark(Canvas c, float x, float y, float r, int color, int alpha) {
        path.reset();
        path.moveTo(x, y - r);
        path.quadTo(x, y, x + r, y);
        path.quadTo(x, y, x, y + r);
        path.quadTo(x, y, x - r, y);
        path.quadTo(x, y, x, y - r);
        fill(color, alpha);
        c.drawPath(path, paint);
    }

    private void note(Canvas c, float x, float y, float r, int color, int alpha) {
        fill(color, alpha);
        c.drawOval(x - r, y, x + r * 0.3f, y + r, paint);
        c.drawRect(x + r * 0.05f, y - r * 1.4f, x + r * 0.3f, y + r * 0.5f, paint);
        c.drawRect(x + r * 0.05f, y - r * 1.4f, x + r, y - r, paint);
    }

    private void drop(Canvas c, float x, float y, float r, int alpha) {
        path.reset();
        path.moveTo(x, y - r * 1.6f);
        path.quadTo(x + r * 1.4f, y + r, x, y + r);
        path.quadTo(x - r * 1.4f, y + r, x, y - r * 1.6f);
        fill(0xFF64D2FF, alpha);
        c.drawPath(path, paint);
    }

    private void letter(Canvas c, String s, float x, float y, float size, int color, int alpha) {
        fill(color, alpha);
        paint.setTextSize(size);
        paint.setTextAlign(Paint.Align.CENTER);
        paint.setFakeBoldText(true);
        c.drawText(s, x, y + size * 0.35f, paint);
    }
}
