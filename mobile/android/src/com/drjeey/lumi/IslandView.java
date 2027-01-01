package com.drjeey.lumi;

import android.accessibilityservice.AccessibilityService;
import android.app.NotificationManager;
import android.content.SharedPreferences;
import android.animation.ValueAnimator;
import android.annotation.SuppressLint;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.DashPathEffect;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.PlaybackState;
import android.os.BatteryManager;
import android.os.SystemClock;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.text.TextUtils;
import android.view.MotionEvent;
import android.view.View;
import android.view.animation.OvershootInterpolator;

import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * Draws the island and takes its touches. Lumi stays inside the pill and moves with it as it opens. Open, it shows one
 * card at a time: swipe sideways for the others, and the last one is always the quick controls.
 */
@SuppressLint("ViewConstructor")
class IslandView extends View {
    private static final int WHITE = 0xFFFFFFFF, GREY = 0xFF9A9AA2, DARK = 0xFF2C2C31, BLACK = 0xFF000000;
    private static final int PEACH = 0xFFFFD9C4, VIOLET = 0xFFB7A6FF, ORANGE = 0xFFFF9F0A;
    private static final int GREEN = 0xFF30D158, RED = 0xFFFF453A;
    private static final long REST_AFTER = 60_000;  // a paused song leaves the pill after a minute

    private final Island island;
    private final float dp;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final TextPaint words = new TextPaint(Paint.ANTI_ALIAS_FLAG);
    private final RectF box = new RectF(), bar = new RectF(), seek = new RectF();
    private final Path path = new Path();
    private final List<RectF> spots = new ArrayList<>();
    private final List<Runnable> presses = new ArrayList<>();

    private final Face face = new Face();
    private final Runnable calmed = this::shape;
    private boolean petted;
    private final java.util.Random luck = new java.util.Random();
    private int rubs, rubWay, pokes;
    private float rubAt;
    private long pokedAt;
    /** Now and then, when nothing is going on, Lumi does something of its own. */
    private final Runnable fidget = this::fidget;
    private final Runnable pet = () -> {
        petted = true;
        react(Face.LOVE);
    };

    private float screen, holeX, holeY, holeW;
    private float open, wide, tall;    // 0 closed to 1 open; the closed pill's width; the open card's height
    private boolean wanted, away, dragging;
    private float drag, downX, downY, fade = 1;
    private long pausedAt, newsUntil, seekLength;
    private Card news;
    private int page;
    private boolean choosing;          // the card is showing Lumi's skins
    private int goalAt;                // which goal the goal card shows
    private String coin;               // the coin opened up on the crypto card, if one is
    private final Runnable prices = () -> {
        shape();
        invalidate();
    };
    private final Runnable morning = this::morningGoal;
    private ValueAnimator opening, widening, sizing;

    private final Runnable close = () -> expand(false);
    private final Runnable tick = this::invalidate;
    private final Runnable settle = this::shape;

    IslandView(Island island) {
        super(island);
        this.island = island;
        dp = getResources().getDisplayMetrics().density;
        tall = 100 * dp;
        face.skin = Skins.get(island, island.getSharedPreferences("lumi", 0).getString("skin", "classic"));
    }

    private void wear(Skins.Skin skin) {
        face.skin = skin;
        getContext().getSharedPreferences("lumi", 0).edit().putString("skin", skin.id).apply();
        react(Face.HELLO);
    }

    void screen(int width, Rect hole) {
        screen = width;
        // A camera in a corner is left alone: the pill stays in the middle
        if (hole != null && Math.abs(hole.exactCenterX() - width / 2f) > width / 6f) hole = null;
        holeX = hole == null ? width / 2f : hole.exactCenterX();
        holeY = hole == null ? 18 * dp : hole.exactCenterY();
        // Room for a camera in the middle even if the phone doesn't say where it is
        holeW = Math.max(30 * dp, hole == null ? 0 : hole.width());
        wide = closedWidth();
        layoutWindow();
        invalidate();
    }

    private void fidget() {
        removeCallbacks(fidget);
        if (away) return;
        if (!store().getString("coin", "").isEmpty()) Coins.refresh(getContext(), 5 * 60_000, prices);
        if (randomGoal()) {
            postDelayed(fidget, 60_000);
            return;
        }
        if (!wanted && !face.reacting() && news == null) {
            int hour = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY);
            int[] by = hour >= 22 || hour < 7 ? new int[]{Face.YAWN, Face.YAWN, Face.PEEK}
                    : Island.playing(island.player) ? new int[]{Face.SING, Face.COOL, Face.STARS}
                    : new int[]{Face.PEEK, Face.WINK, Face.YAWN, Face.SNEEZE, Face.SING, Face.LAUGH, Face.COOL};
            react(by[luck.nextInt(by.length)], false);
        }
        postDelayed(fidget, 40_000 + luck.nextInt(50_000));
    }

    /** Nothing open and nothing pressing, and the phone isn't on Do Not Disturb. */
    private boolean free() {
        return !away && !wanted && news == null && !face.reacting() && Media.live.isEmpty()
                && getContext().getSystemService(NotificationManager.class).getCurrentInterruptionFilter()
                <= NotificationManager.INTERRUPTION_FILTER_ALL;
    }

    private SharedPreferences store() {
        return getContext().getSharedPreferences("lumi", 0);
    }

    /** A goal comes up by itself every 45 minutes to 2 hours of the screen being used. */
    private boolean randomGoal() {
        if (!store().getBoolean("goalPops", true) || !free()) return false;
        long now = System.currentTimeMillis(), next = store().getLong("goalNext", 0);
        if (next != 0 && now < next) return false;
        Goals.Goal g = next == 0 ? null : Goals.any(getContext(), luck);
        int wait = next == 0 ? 10 + luck.nextInt(10) : 45 + luck.nextInt(75);
        store().edit().putLong("goalNext", now + wait * 60_000L).apply();
        if (g == null) return false;
        goal(g.id);
        return true;
    }

    /** Once a day, the goal whose date is closest. */
    private void morningGoal() {
        Goals.Goal g = Goals.soonest(getContext());
        if (g == null || store().getLong("goalDay", 0) == Goals.today() || !store().getBoolean("goalPops", true) || !free()) return;
        store().edit().putLong("goalDay", Goals.today()).apply();
        goal(g.id);
    }

    void goal(String id) {
        Card c = new Card(Card.GOAL);
        c.key = id;
        news(c);
    }

    /** The price shown in the closed pill, if you chose one. */
    private Coins.Coin pinned() {
        Coins.Coin c = Coins.find(store().getString("coin", ""));
        return c != null && c.price > 0 ? c : null;
    }

    private void pin(String id) {
        store().edit().putString("coin", id).apply();
        shape();
    }

    /** Rubbing the pill back and forth tickles. */
    private boolean tickle(int what, float x) {
        if (what == MotionEvent.ACTION_DOWN) {
            rubs = rubWay = 0;
            rubAt = x;
        } else if (what == MotionEvent.ACTION_MOVE && Math.abs(x - rubAt) > 8 * dp) {
            int way = x > rubAt ? 1 : -1;
            if (rubWay != 0 && way != rubWay) rubs++;
            rubWay = way;
            rubAt = x;
            if (rubs == 3) {
                rubs++;
                removeCallbacks(pet);
                petted = true;
                react(Face.LAUGH);
            }
        }
        return rubs > 3;
    }

    void away(boolean now) {
        away = now;
        removeCallbacks(fidget);
        removeCallbacks(morning);
        if (!now) {
            postDelayed(fidget, 20_000);
            postDelayed(morning, 6000);
            if (!store().getString("coin", "").isEmpty()) Coins.refresh(getContext(), 5 * 60_000, prices);
        }
        removeCallbacks(tick);
        if (now) {
            removeCallbacks(close);
            if (opening != null) opening.cancel();
            open = 0;
            wanted = false;
            choosing = false;
            coin = null;
            news = null;
            face.calm();
            removeCallbacks(pet);
        }
        setVisibility(now ? GONE : VISIBLE);
        layoutWindow();
        if (!now) invalidate();
    }

    /** Lumi pops out of the closed pill for a moment; in an open card it reacts where it sits. */
    void react(int mood) {
        react(mood, true);
    }

    void react(int mood, boolean pop) {
        if (away) return;
        face.react(mood, pop);
        removeCallbacks(calmed);
        postDelayed(calmed, face.left() + 30);
        layoutWindow();
        invalidate();
    }

    void music() {
        if (Island.playing(island.player)) pausedAt = 0;
        else if (pausedAt == 0) pausedAt = SystemClock.elapsedRealtime();
        removeCallbacks(settle);
        if (pausedAt > 0) postDelayed(settle, REST_AFTER + 100);
        shape();
    }

    /** Passing news: a line in the closed pill, or a card of its own for messages and charging. */
    void news(Card c) {
        if (away) return;
        boolean card = c.kind == Card.MESSAGE || c.kind == Card.CHARGE || c.kind == Card.GOAL;
        if (card && wanted && news == null) return;  // don't take over what you are looking at
        if (card) choosing = false;  // a message or the charger goes over the skins
        news = c;
        newsUntil = SystemClock.elapsedRealtime() + (c.kind == Card.GOAL ? 10_000 : c.kind == Card.MESSAGE ? 6000 : 3800);
        removeCallbacks(settle);
        postDelayed(settle, newsUntil - SystemClock.elapsedRealtime() + 50);
        if (c.kind == Card.MESSAGE) face.react(Face.SURPRISE);
        if (c.kind == Card.GOAL) face.react(Face.STARS);
        if (card) expand(true);
        shape();
    }

    /** Opens on the first card of this kind, for a ringing phone. */
    void open(int kind) {
        if (away) return;
        news = null;
        choosing = false;
        List<Card> all = cards();
        for (int i = 0; i < all.size(); i++) {
            if (all.get(i).kind == kind) {
                page = i;
                break;
            }
        }
        expand(true);
        removeCallbacks(close);
        postDelayed(close, 30_000);
        shape();
    }

    private boolean withMusic() {
        MediaController p = island.player;
        return p != null && p.getMetadata() != null && (pausedAt == 0 || SystemClock.elapsedRealtime() - pausedAt < REST_AFTER);
    }

    /** Everything going on, most important first, then the quick controls. */
    private List<Card> cards() {
        List<Card> all = new ArrayList<>();
        for (Card c : Media.live.values()) all.add(c);
        if (island.timerEnd > 0 || island.timerLeft > 0) {
            Card t = new Card(Card.TIMER);
            t.title = island.timerLeft > 0 ? "Paused" : "Timer";
            t.color = ORANGE;
            t.clock = island.timerLeft == 0;
            t.down = true;
            t.when = island.timerEnd;
            t.buttons.add(new Card.Button(island.timerLeft > 0 ? "Resume" : "Pause", 0xFF4A3511, island::pause));
            t.buttons.add(new Card.Button("Cancel", DARK, () -> island.timer(0)));
            all.add(t);
        }
        long focus = getContext().getSharedPreferences("lumi", 0).getLong("focusEnd", 0);
        if (focus > System.currentTimeMillis()) {
            Card f = new Card(Card.TIMER);
            f.title = "Focus";
            f.color = PEACH;
            f.clock = f.down = true;
            f.when = focus;
            f.open = island::openLumi;
            all.add(f);
        }
        if (island.player != null && island.player.getMetadata() != null && (withMusic() || wanted)) all.add(new Card(Card.MEDIA));
        all.add(new Card(Card.TOOLS));
        all.add(new Card(Card.GOAL));
        all.add(new Card(Card.CRYPTO));
        all.sort((a, b) -> a.kind - b.kind);
        return all;
    }

    private Card current() {
        if (choosing) return new Card(Card.SKINS);
        if (news != null && SystemClock.elapsedRealtime() < newsUntil && (news.kind == Card.MESSAGE || news.kind == Card.CHARGE || news.kind == Card.GOAL)) return news;
        List<Card> all = cards();
        page = Math.max(0, Math.min(page, all.size() - 1));
        return all.get(page);
    }

    private Card line() {
        return news != null && news.kind == Card.NEWS && SystemClock.elapsedRealtime() < newsUntil ? news : null;
    }

    // Sizes: the closed pill is centred on the camera, with the same room on both sides of it
    private float closedWidth() {
        Card n = line();
        if (n != null) {
            words.setTextSize(13 * dp);
            float need = Math.max(words.measureText(String.valueOf(n.title)) + 34 * dp, words.measureText(String.valueOf(n.text))) + 24 * dp;
            return Math.min(screen - 16 * dp, holeW + 2 * need);
        }
        Card first = cards().get(0);
        float side = first.kind == Card.CALL || first.kind == Card.TIMER || first.kind == Card.NAV ? 62
                : first.kind == Card.MEDIA || first.kind == Card.PROGRESS ? 46 : first.kind >= Card.TOOLS && pinned() != null ? 80 : 36;
        return holeW + 2 * side * dp;
    }

    private float pillHeight() {
        return 32 * dp;
    }

    private float pillTop() {
        return Math.max(2 * dp, holeY - pillHeight() / 2);
    }

    private float openWidth() {
        return Math.min(screen - 16 * dp, 420 * dp);
    }

    private float height(Card c) {
        switch (c.kind) {
            case Card.MEDIA: return 196 * dp;
            case Card.TOOLS: return 244 * dp;
            case Card.GOAL: return goalHeight(shownGoal(c));
            case Card.CRYPTO: return (coin == null ? 236 : 274) * dp;
            case Card.SKINS: return 48 * dp + rows() * 58 * dp;
            case Card.CHARGE: return 92 * dp;
            case Card.MESSAGE: return 112 * dp;
            default: return (c.buttons.isEmpty() ? 112 : 166) * dp;
        }
    }

    /** The pill and the card follow what there is to show. */
    void shape() {
        if (screen == 0) return;
        if (news != null && SystemClock.elapsedRealtime() >= newsUntil) {
            boolean card = news.kind != Card.NEWS;
            news = null;
            if (card) expand(false);
        }
        float to = closedWidth();
        if (widening != null) widening.cancel();
        if (to != wide && !away) {
            widening = ValueAnimator.ofFloat(wide, to);
            widening.setDuration(260);
            widening.addUpdateListener(a -> {
                wide = (float) a.getAnimatedValue();
                layoutWindow();
                invalidate();
            });
            widening.start();
        }
        if (wanted) size();
        layoutWindow();
        invalidate();
    }

    private void size() {
        float to = height(current());
        if (sizing != null) sizing.cancel();
        if (open < 0.05f) {
            tall = to;
            return;
        }
        if (to == tall) return;
        sizing = ValueAnimator.ofFloat(tall, to);
        sizing.setDuration(220);
        sizing.addUpdateListener(a -> {
            tall = (float) a.getAnimatedValue();
            layoutWindow();
            invalidate();
        });
        sizing.start();
    }

    void expand(boolean yes) {
        removeCallbacks(close);
        if (yes) postDelayed(close, 8000);
        else {
            news = null;
            choosing = false;
            coin = null;
        }
        if (wanted == yes) {
            if (yes) size();
            return;
        }
        wanted = yes;
        if (yes) size();
        if (opening != null) opening.cancel();
        opening = ValueAnimator.ofFloat(open, yes ? 1 : 0);
        opening.setDuration(yes ? 380 : 240);
        if (yes) opening.setInterpolator(new OvershootInterpolator(0.8f));
        opening.addUpdateListener(a -> {
            open = (float) a.getAnimatedValue();
            if (open == 0) page = 0;
            layoutWindow();
            invalidate();
        });
        layoutWindow();  // big before it grows; small again only once it has shrunk
        opening.start();
    }

    private boolean big() {
        return wanted || open > 0.001f;
    }

    private void layoutWindow() {
        if (screen == 0) return;
        boolean big = big();
        boolean out = !big && face.reacting();
        float width = big ? Math.min(screen, openWidth() + 16 * dp) : Math.max(wide, closedWidth()) + (out ? 40 * dp : 0);
        float high = big ? Math.max(tall, height(current())) + 24 * dp : out ? pillHeight() + 40 * dp : pillHeight();
        float x = big ? (screen - width) / 2 : holeX - width / 2;
        island.window(Math.round(x), Math.round(pillTop()), Math.round(width), Math.round(high));
    }

    private static float mix(float a, float b, float t) {
        return a + (b - a) * t;
    }

    @Override
    protected void onDraw(Canvas c) {
        float winLeft = big() ? (screen - getWidth()) / 2 : holeX - getWidth() / 2f;
        float pop = big() ? 0 : face.swell();
        float closedW = wide + 28 * dp * pop, closedH = pillHeight() + 34 * dp * pop;
        float left = mix(holeX - closedW / 2, (screen - openWidth()) / 2, open) - winLeft;
        float width = mix(closedW, openWidth(), open);
        float high = mix(closedH, tall, open);
        box.set(left, 0, left + width, high);
        paint.setStyle(Paint.Style.FILL);
        paint.setShader(null);
        paint.setColor(BLACK);
        float corner = mix(Math.min(closedH / 2, 26 * dp), 34 * dp, Math.min(1, open));
        c.drawRoundRect(box, corner, corner, paint);

        float t = Math.max(0, Math.min(1, open));
        boolean moving = Island.playing(island.player);
        long now = SystemClock.elapsedRealtime();
        spots.clear();
        presses.clear();
        seek.setEmpty();

        // Lumi: in the pill's left end, under the camera while reacting, and at the top left once it opens
        float lean = Math.min(1, pop);
        float home = mix(box.left + 18 * dp, box.centerX(), lean);
        float faceX = mix(home, box.left + 34 * dp, t);
        float faceY = mix(pillHeight() / 2, closedH - 18 * dp, lean) * (1 - t) + (pillHeight() / 2 + (face.skin.id.equals("classic") ? 3 : 5) * dp) * t;
        int hour = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY);
        boolean charge = news != null && news.kind == Card.CHARGE;
        c.save();
        c.clipRect(box);
        // Ears and hats need a little more room in the closed pill
        float size = face.skin.id.equals("classic") ? 12 : 10.5f;
        face.draw(c, faceX, faceY, mix(mix(size, 15, lean), 15, t) * dp, moving || charge, island.timerEnd > 0, hour >= 23 || hour < 6);
        c.restore();

        if (t < 0.5f) closed(c, moving, now, 1 - t * 2);
        if (t > 0.5f) {
            c.save();
            c.clipRect(box);
            opened(c, moving, now, (t - 0.5f) * 2);
            c.restore();
        }

        removeCallbacks(tick);
        if (away) return;
        Card first = cards().get(0);
        boolean running = first.kind == Card.CALL || first.kind == Card.TIMER;
        boolean busy = first.kind == Card.PROGRESS && first.busy;
        if (face.reacting()) postDelayed(tick, 16);
        else postDelayed(tick, moving || busy ? 66 : running || wanted ? 500 : now % 4200 > 4000 ? 60 : 4000 - now % 4200);
    }

    /** What the closed pill says. */
    private void closed(Canvas c, boolean moving, long now, float alpha) {
        float y = pillHeight() / 2, right = box.right - 12 * dp;
        Card n = line();
        if (n != null) {
            label(c, String.valueOf(n.title), box.left + 36 * dp, y, 13, WHITE, Paint.Align.LEFT, alpha);
            label(c, String.valueOf(n.text), right, y, 13, n.color, Paint.Align.RIGHT, alpha);
            return;
        }
        Card first = cards().get(0);
        if (first.kind == Card.CALL) {
            label(c, first.ringing ? "Call" : clock(System.currentTimeMillis() - first.when), right, y, 13, first.color, Paint.Align.RIGHT, alpha);
        } else if (first.kind == Card.TIMER) {
            label(c, time(first), right, y, 13, first.color, Paint.Align.RIGHT, alpha);
        } else if (first.kind == Card.NAV) {
            words.setTextSize(13 * dp);
            CharSequence far = TextUtils.ellipsize(first.title, words, 52 * dp, TextUtils.TruncateAt.END);
            label(c, far.toString(), right, y, 13, first.color, Paint.Align.RIGHT, alpha);
        } else if (first.kind == Card.MEDIA) {
            bars(c, box.right - 16 * dp, y, moving, now, alpha);
        } else if (first.kind == Card.PROGRESS) {
            ring(c, box.right - 18 * dp, y, 9 * dp, first, now, alpha);
        } else if (pinned() != null) {
            Coins.Coin p = pinned();
            String change = String.format(Locale.US, "%+.1f%%", p.change);
            label(c, change, right, y, 12, p.change < 0 ? RED : GREEN, Paint.Align.RIGHT, alpha);
            words.setTextSize(12 * dp);
            label(c, p.symbol, right - words.measureText(change) - 5 * dp, y, 12, WHITE, Paint.Align.RIGHT, alpha);
        }
    }

    private void opened(Canvas c, boolean moving, long now, float alpha) {
        float l = box.left + 20 * dp, r = box.right - 20 * dp, top = pillHeight() + 8 * dp;
        Card card = current();
        String who = card.kind == Card.MEDIA ? "Lumi" : card.kind == Card.CALL ? (card.ringing ? "Incoming call" : "On a call")
                : card.kind == Card.NAV ? "Directions" : card.kind == Card.TIMER ? "Timer" : card.kind == Card.PROGRESS ? "In progress"
                : card.kind == Card.MESSAGE ? "New" : card.kind == Card.CHARGE ? "Charging"
                : card.kind == Card.SKINS ? "Skins \u00B7 " + face.skin.name : card.kind == Card.GOAL ? "Goal"
                : card.kind == Card.CRYPTO ? "Crypto" : "Lumi";
        // the floating bits of a reaction need the room beside Lumi
        if (!face.reacting()) label(c, who, box.left + 56 * dp, pillHeight() / 2 + 3 * dp, 12, GREY, Paint.Align.LEFT, alpha);
        if (card.kind == Card.MEDIA) bars(c, r - 8 * dp, pillHeight() / 2 + 3 * dp, moving, now, alpha);
        fade = alpha;

        switch (card.kind) {
            case Card.MEDIA:
                player(c, l, r, top, moving, alpha);
                break;
            case Card.TOOLS:
                tools(c, l, r, top, alpha);
                break;
            case Card.GOAL:
                goalCard(c, shownGoal(card), card == news, l, r, top, alpha);
                break;
            case Card.CRYPTO:
                Coins.refresh(getContext(), 60_000, prices);
                if (coin == null) coins(c, l, r, top, alpha);
                else coinDetail(c, Coins.find(coin), l, r, top, alpha);
                break;
            case Card.SKINS:
                skins(c, l, r, top, alpha);
                break;
            case Card.CHARGE:
                charging(c, card, l, r, top + 18 * dp, alpha);
                break;
            default:
                plain(c, card, l, r, top, now, alpha);
        }
        // one dot for each card
        if (card != news && card.kind != Card.SKINS) {
            int count = cards().size();
            float x = box.centerX() - (count - 1) * 5 * dp;
            for (int i = 0; i < count && count > 1; i++) {
                fill(i == page ? WHITE : 0xFF55555C, alpha);
                c.drawCircle(x + i * 10 * dp, box.bottom - 8 * dp, 2.5f * dp, paint);
            }
        }
    }

    /** Calls, timers, directions, downloads and messages: a picture, two lines, then buttons. */
    private void plain(Canvas c, Card card, float l, float r, float top, long now, float alpha) {
        float text = l;
        if (card.icon != null) {
            picture(c, card.icon, l, top, 48 * dp, card.kind == Card.CALL || card.kind == Card.MESSAGE ? 24 * dp : 10 * dp, alpha);
            text = l + 60 * dp;
        }
        float end = r;
        if (card.kind == Card.TIMER) {
            label(c, time(card), r, top + 24 * dp, 38, card.color, Paint.Align.RIGHT, alpha);
            end = r - 130 * dp;
        } else if (card.kind == Card.PROGRESS) {
            ring(c, r - 20 * dp, top + 24 * dp, 17 * dp, card, now, alpha);
            end = r - 50 * dp;
        } else if (card.kind == Card.CALL && !card.ringing) {
            label(c, clock(System.currentTimeMillis() - card.when), r, top + 24 * dp, 18, card.color, Paint.Align.RIGHT, alpha);
            end = r - 70 * dp;
        }
        boolean nav = card.kind == Card.NAV;
        line(c, card.title, text, end, top + 14 * dp, nav ? 24 : 17, WHITE, true, alpha);
        if (card.kind != Card.TIMER || card.text != null) line(c, card.text, text, end, top + 37 * dp, nav ? 16 : 14, GREY, false, alpha);
        bar.set(l, top, r, top + 52 * dp);
        if (card.open != null) spot(bar, () -> {
            expand(false);
            card.open.run();
        });
        int count = card.buttons.size();
        if (count == 0) return;
        float each = (r - l - (count - 1) * 8 * dp) / count;
        for (int i = 0; i < count; i++) {
            Card.Button b = card.buttons.get(i);
            float x = l + i * (each + 8 * dp);
            pill(c, b.label, x, top + 60 * dp, x + each, top + 102 * dp, b.color, WHITE, b.press, alpha);
        }
    }

    /** A green bar with a glowing end, and how long is left. */
    private void charging(Canvas c, Card card, float l, float r, float y, float alpha) {
        boolean time = card.text.length() > 0;
        float from = l + 4 * dp, to = time ? r - 58 * dp : r - 4 * dp;
        float head = from + Math.max(40 * dp, (to - from) * card.progress / 100f);
        fill(0xFF26262B, alpha);
        c.drawRoundRect(from, y - 4 * dp, to, y + 4 * dp, 4 * dp, 4 * dp, paint);
        paint.setShader(new LinearGradient(from, 0, head, 0, 0xFF0B5A24, card.color, Shader.TileMode.CLAMP));
        paint.setAlpha((int) (255 * alpha));
        c.drawRoundRect(from, y - 4 * dp, head, y + 4 * dp, 4 * dp, 4 * dp, paint);
        paint.setShader(null);
        paint.setColor(card.color);
        for (int i = 3; i > 0; i--) {  // the glow
            paint.setAlpha((int) (28 * alpha));
            c.drawRoundRect(head - 44 * dp - i * 4 * dp, y - 12 * dp - i * 4 * dp, head + i * 4 * dp, y + 12 * dp + i * 4 * dp, 24 * dp, 24 * dp, paint);
        }
        fill(card.color, alpha);
        c.drawRoundRect(head - 44 * dp, y - 12 * dp, head, y + 12 * dp, 12 * dp, 12 * dp, paint);
        label(c, card.progress + "%", head - 22 * dp, y, 13, BLACK, Paint.Align.CENTER, alpha);
        if (time) label(c, card.text.toString(), r, y, 15, card.color, Paint.Align.RIGHT, alpha);
    }

    /** The clock and battery, timers, and the buttons reached for most. */
    private void tools(Canvas c, float l, float r, float top, float alpha) {
        Date now = new Date();
        label(c, new SimpleDateFormat("H:mm", Locale.getDefault()).format(now), l, top + 18 * dp, 30, WHITE, Paint.Align.LEFT, alpha);
        label(c, new SimpleDateFormat("EEEE d MMMM", Locale.getDefault()).format(now), l, top + 44 * dp, 13, GREY, Paint.Align.LEFT, alpha);
        int battery = getContext().getSystemService(BatteryManager.class).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
        Card ring = new Card(Card.PROGRESS);
        ring.progress = battery;
        ring.max = 100;
        ring.color = battery <= 20 ? 0xFFFF453A : 0xFF30D158;
        ring(c, r - 26 * dp, top + 26 * dp, 24 * dp, ring, 0, alpha);
        label(c, battery + "", r - 26 * dp, top + 26 * dp, 14, WHITE, Paint.Align.CENTER, alpha);

        float each = (r - l - 3 * 8 * dp) / 4;
        String[] names = {"1 min", "5 min", "10 min", "25 min"};
        int[] minutes = {1, 5, 10, 25};
        for (int i = 0; i < 4; i++) {
            float x = l + i * (each + 8 * dp);
            long ms = minutes[i] * 60_000L;
            pill(c, names[i], x, top + 62 * dp, x + each, top + 96 * dp, 0xFF3B2A0C, ORANGE, () -> {
                island.timer(ms);
                page = 0;
                shape();
            }, alpha);
        }
        pill(c, "Torch", l, top + 104 * dp, l + each, top + 138 * dp, island.torch ? 0xFFFFD60A : DARK, island.torch ? BLACK : WHITE, () -> {
            expand(true);
            island.light();
        }, alpha);
        String[] also = {"Camera", "Screenshot", "Lock"};
        Runnable[] does = {island::camera, island::screenshot, island::lock};
        for (int i = 0; i < 3; i++) {
            float x = l + (i + 1) * (each + 8 * dp);
            Runnable go = does[i];
            pill(c, also[i], x, top + 104 * dp, x + each, top + 138 * dp, DARK, WHITE, () -> {
                expand(false);
                go.run();
            }, alpha);
        }
        float half = (r - l - 2 * 8 * dp) / 3;
        pill(c, "Skins", l + half + 8 * dp, top + 146 * dp, r - half - 8 * dp, top + 180 * dp, 0xFF2E2746, VIOLET, () -> {
            choosing = true;
            shape();
        }, alpha);
        pill(c, "Quick settings", l, top + 146 * dp, l + half, top + 180 * dp, DARK, WHITE, () -> {
            expand(false);
            island.notices();
        }, alpha);
        pill(c, "Open Lumi", r - half, top + 146 * dp, r, top + 180 * dp, 0xFF4A3529, PEACH, () -> {
            expand(false);
            island.openLumi();
        }, alpha);
    }

    // --- Goals ---

    /** The goal on this card: the one that popped up, or the one reached with Next. */
    private Goals.Goal shownGoal(Card card) {
        if (card.key != null) return Goals.find(getContext(), card.key);
        List<Goals.Goal> open = Goals.open(getContext());
        return open.isEmpty() ? null : open.get(goalAt % open.size());
    }

    private StaticLayout wrap(String s, float width) {
        TextPaint p = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        p.setTextSize(17 * dp);
        p.setColor(WHITE);
        return StaticLayout.Builder.obtain(s, 0, s.length(), p, (int) width).setMaxLines(3)
                .setEllipsize(TextUtils.TruncateAt.END).setAlignment(Layout.Alignment.ALIGN_NORMAL).build();
    }

    /** Room for the date under the words: a week of days, or dots for the time gone. */
    private float dateHeight(Goals.Goal g) {
        if (!g.dated()) return 0;
        return (g.left() >= 0 && g.left() < 7 ? 76 : g.left() < 0 ? 24 : 58) * dp;
    }

    private float goalHeight(Goals.Goal g) {
        if (g == null) return 166 * dp;
        return pillHeight() + 8 * dp + wrap(g.text, openWidth() - 40 * dp).getHeight() + 10 * dp + dateHeight(g) + 60 * dp;
    }

    private void goalCard(Canvas c, Goals.Goal g, boolean popped, float l, float r, float top, float alpha) {
        if (g == null) {
            line(c, "Write a goal and I'll bring it up now and then.", l, r, top + 18 * dp, 15, GREY, false, alpha);
            pill(c, "Write a goal", l, top + 44 * dp, r, top + 86 * dp, 0xFF4A3511, ORANGE, () -> {
                expand(false);
                island.goals();
            }, alpha);
            return;
        }
        if (g.dated() && !face.reacting()) {
            label(c, g.when(), r, pillHeight() / 2 + 3 * dp, 12, g.left() < 0 ? RED : g.left() <= 3 ? ORANGE : GREY, Paint.Align.RIGHT, alpha);
        }
        StaticLayout words = wrap(g.text, r - l);
        words.getPaint().setAlpha((int) (255 * alpha));
        c.save();
        c.translate(l, top);
        words.draw(c);
        c.restore();
        float y = top + words.getHeight() + 10 * dp;
        if (g.dated()) {
            if (g.left() < 0) {
                label(c, "Was due " + g.date(), l, y + 9 * dp, 13, RED, Paint.Align.LEFT, alpha);
            } else if (g.left() < 7) {
                week(c, g, l, r, y, alpha);
            } else {
                label(c, "Due " + g.date(), l, y + 9 * dp, 13, GREY, Paint.Align.LEFT, alpha);
                label(c, Math.round(g.gone() * 100) + "% of the time gone", r, y + 9 * dp, 13, WHITE, Paint.Align.RIGHT, alpha);
                int lit = Math.round(g.gone() * 24);
                for (int i = 0; i < 24; i++) {
                    fill(i < lit ? WHITE : 0xFF3A3A40, alpha);
                    c.drawCircle(l + 5 * dp + (i % 12) * (r - l - 10 * dp) / 11, y + 30 * dp + (i / 12) * 16 * dp, 5 * dp, paint);
                }
            }
            y += dateHeight(g);
        }
        boolean more = !popped && Goals.open(getContext()).size() > 1;
        float each = (r - l - (more ? 2 : 1) * 8 * dp) / (more ? 3 : 2), x = l;
        pill(c, "Done \u2713", x, y + 4 * dp, x + each, y + 40 * dp, 0xFF12381F, GREEN, () -> {
            Goals.done(getContext(), g.id, true);
            news = null;
            expand(false);
            react(Face.PARTY);
        }, alpha);
        x += each + 8 * dp;
        if (more) {
            pill(c, "Next", x, y + 4 * dp, x + each, y + 40 * dp, DARK, WHITE, () -> {
                goalAt = (goalAt + 1) % Goals.open(getContext()).size();
                shape();
            }, alpha);
            x += each + 8 * dp;
        }
        pill(c, "My goals", x, y + 4 * dp, x + each, y + 40 * dp, DARK, WHITE, () -> {
            expand(false);
            island.goals();
        }, alpha);
    }

    /** Seven days from today, with the goal's day ringed. */
    private void week(Canvas c, Goals.Goal g, float l, float r, float y, float alpha) {
        float each = (r - l) / 7;
        for (int i = 0; i < 7; i++) {
            LocalDate day = LocalDate.now().plusDays(i);
            float x = l + each * (i + 0.5f);
            label(c, day.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.getDefault()), x, y + 10 * dp, 12, GREY, Paint.Align.CENTER, alpha);
            boolean due = i == g.left();
            if (i == 0 || due) {
                fill(due ? ORANGE : WHITE, alpha);
                c.drawCircle(x, y + 36 * dp, 13 * dp, paint);
            }
            label(c, String.valueOf(day.getDayOfMonth()), x, y + 36 * dp, 14, i == 0 || due ? BLACK : WHITE, Paint.Align.CENTER, alpha);
        }
        label(c, "Due " + g.date(), l, y + 63 * dp, 12, GREY, Paint.Align.LEFT, alpha);
    }

    // --- Crypto ---

    private void badge(Canvas c, Coins.Coin k, float x, float y, float alpha) {
        fill(k.color, alpha);
        c.drawCircle(x, y, 13 * dp, paint);
        label(c, k.mark, x, y, 15, WHITE, Paint.Align.CENTER, alpha);
    }

    /** The week's prices as a line, with a dashed one at where the week began. */
    private void chart(Canvas c, float[] v, float l, float top, float r, float bottom, boolean base, int color, float alpha) {
        if (v.length < 2) return;
        float low = v[0], high = v[0];
        for (float p : v) {
            low = Math.min(low, p);
            high = Math.max(high, p);
        }
        float span = Math.max(high - low, 1e-9f);
        path.reset();
        for (int i = 0; i < v.length; i++) {
            float x = l + (r - l) * i / (v.length - 1), y = bottom - (bottom - top) * (v[i] - low) / span;
            if (i == 0) path.moveTo(x, y);
            else path.lineTo(x, y);
        }
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(1.6f * dp);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setColor(color);
        paint.setAlpha((int) (255 * alpha));
        c.drawPath(path, paint);
        if (base) {
            float y = bottom - (bottom - top) * (v[0] - low) / span;
            paint.setColor(GREY);
            paint.setStrokeWidth(dp);
            paint.setAlpha((int) (150 * alpha));
            paint.setPathEffect(new DashPathEffect(new float[]{4 * dp, 4 * dp}, 0));
            c.drawLine(l, y, r, y, paint);
            paint.setPathEffect(null);
        }
        paint.setStyle(Paint.Style.FILL);
    }

    private void coins(Canvas c, float l, float r, float top, float alpha) {
        if (!face.reacting()) {
            String note = Coins.failed ? "no connection" : Coins.at == 0 ? "getting prices\u2026" : Coins.ago();
            label(c, note, r, pillHeight() / 2 + 3 * dp, 12, GREY, Paint.Align.RIGHT, alpha);
        }
        for (int i = 0; i < Coins.ALL.length; i++) {
            Coins.Coin k = Coins.ALL[i];
            float y = top + 20 * dp + i * 44 * dp;
            badge(c, k, l + 13 * dp, y, alpha);
            label(c, k.symbol, l + 34 * dp, y - 8 * dp, 14, WHITE, Paint.Align.LEFT, alpha);
            label(c, k.name, l + 34 * dp, y + 9 * dp, 11, GREY, Paint.Align.LEFT, alpha);
            if (k.price <= 0) {
                label(c, "\u2014", r, y, 14, GREY, Paint.Align.RIGHT, alpha);
                continue;
            }
            chart(c, k.week, l + 104 * dp, y - 12 * dp, r - 88 * dp, y + 12 * dp, false, k.change < 0 ? RED : GREEN, alpha);  // the colour of the number beside it
            label(c, Coins.money(k.price), r, y - 8 * dp, 14, WHITE, Paint.Align.RIGHT, alpha);
            label(c, Coins.percent(k.change), r, y + 9 * dp, 11, k.change < 0 ? RED : GREEN, Paint.Align.RIGHT, alpha);
            bar.set(l, y - 22 * dp, r, y + 22 * dp);
            spot(bar, () -> {
                coin = k.id;
                shape();
            });
        }
    }

    private void coinDetail(Canvas c, Coins.Coin k, float l, float r, float top, float alpha) {
        badge(c, k, l + 13 * dp, top + 16 * dp, alpha);
        label(c, k.symbol, l + 34 * dp, top + 8 * dp, 11, GREY, Paint.Align.LEFT, alpha);
        label(c, k.name, l + 34 * dp, top + 25 * dp, 15, WHITE, Paint.Align.LEFT, alpha);
        label(c, Coins.failed ? "no connection" : "updated", r, top + 8 * dp, 11, GREY, Paint.Align.RIGHT, alpha);
        label(c, Coins.ago(), r, top + 25 * dp, 14, WHITE, Paint.Align.RIGHT, alpha);
        String price = Coins.money(k.price);
        label(c, price, l, top + 62 * dp, 32, WHITE, Paint.Align.LEFT, alpha);
        words.setTextSize(32 * dp);
        float after = l + words.measureText(price) + 10 * dp;
        label(c, Coins.percent(k.change), after, top + 56 * dp, 13, k.change < 0 ? RED : GREEN, Paint.Align.LEFT, alpha);
        label(c, "24 hours", after, top + 73 * dp, 11, GREY, Paint.Align.LEFT, alpha);
        chart(c, k.week, l, top + 90 * dp, r, top + 150 * dp, true, k.week.length > 1 && k.week[k.week.length - 1] < k.week[0] ? RED : GREEN, alpha);
        label(c, "7 days", r, top + 162 * dp, 11, GREY, Paint.Align.RIGHT, alpha);
        float half = (r - l - 8 * dp) / 2;
        pill(c, "All coins", l, top + 174 * dp, l + half, top + 210 * dp, DARK, WHITE, () -> {
            coin = null;
            shape();
        }, alpha);
        boolean in = k.id.equals(store().getString("coin", ""));
        pill(c, in ? "Remove from pill" : "Show in pill", r - half, top + 174 * dp, r, top + 210 * dp,
                in ? DARK : 0xFF12381F, in ? WHITE : GREEN, () -> pin(in ? "" : k.id), alpha);
    }

    private int columns() {
        return Math.max(4, (int) ((openWidth() - 32 * dp) / (60 * dp)));
    }

    private int rows() {
        return (Skins.all(getContext()).size() + columns() - 1) / columns();
    }

    /** Every skin, as Lumi would look in it. Tap one to wear it. */
    private void skins(Canvas c, float l, float r, float top, float alpha) {
        int across = columns(), i = 0;
        float each = (r - l) / across;
        for (Skins.Skin skin : Skins.all(getContext()).values()) {
            float x = l + (i % across) * each, y = top + (i / across) * 58 * dp;
            bar.set(x + 2 * dp, y, x + each - 2 * dp, y + 54 * dp);
            fill(skin == face.skin ? 0xFF4A3F75 : 0xFF17171A, alpha);
            c.drawRoundRect(bar, 14 * dp, 14 * dp, paint);
            if (alpha > 0.6f) face.portrait(c, skin, x + each / 2, y + 29 * dp, 15 * dp);
            spot(bar, () -> wear(skin));
            i++;
        }
    }

    private void player(Canvas c, float l, float r, float top, boolean moving, float alpha) {
        MediaController p = island.player;
        MediaMetadata m = p == null ? null : p.getMetadata();
        if (m == null) return;
        Bitmap art = m.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
        if (art == null) art = m.getBitmap(MediaMetadata.METADATA_KEY_ART);
        if (art == null) art = m.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON);
        float text = l;
        if (art != null) {
            picture(c, art, l, top, 52 * dp, 12 * dp, alpha);
            text = l + 64 * dp;
        }
        CharSequence title = m.getText(MediaMetadata.METADATA_KEY_TITLE);
        if (title == null) title = m.getText(MediaMetadata.METADATA_KEY_DISPLAY_TITLE);
        CharSequence artist = m.getText(MediaMetadata.METADATA_KEY_ARTIST);
        if (artist == null) artist = m.getText(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE);
        line(c, title, text, r, top + 19 * dp, 17, WHITE, true, alpha);
        line(c, artist, text, r, top + 41 * dp, 14, GREY, false, alpha);
        bar.set(l, top, r, top + 52 * dp);
        if (p.getSessionActivity() != null) spot(bar, () -> {
            expand(false);
            try {
                p.getSessionActivity().send();
            } catch (android.app.PendingIntent.CanceledException gone) {
                // the music app has closed
            }
        });

        long length = m.getLong(MediaMetadata.METADATA_KEY_DURATION);
        float y = top + 72 * dp;
        if (length > 0) {
            long at = dragging ? (long) (drag * length) : position(p, length);
            float from = l + 42 * dp, to = r - 42 * dp, knob = from + (to - from) * at / length;
            seek.set(from, y - 18 * dp, to, y + 18 * dp);
            seekLength = length;
            label(c, clock(at), l, y, 11, GREY, Paint.Align.LEFT, alpha);
            label(c, "-" + clock(length - at), r, y, 11, GREY, Paint.Align.RIGHT, alpha);
            fill(0xFF3A3A40, alpha);
            c.drawRoundRect(from, y - 3 * dp, to, y + 3 * dp, 3 * dp, 3 * dp, paint);
            fill(WHITE, alpha);
            c.drawRoundRect(from, y - 3 * dp, knob, y + 3 * dp, 3 * dp, 3 * dp, paint);
            if (dragging) c.drawCircle(knob, y, 7 * dp, paint);
        }

        float by = top + 112 * dp, mid = box.centerX();
        fill(WHITE, alpha);
        skip(c, mid - 72 * dp, by, -1);
        skip(c, mid + 72 * dp, by, 1);
        if (moving) {
            c.drawRoundRect(mid - 10 * dp, by - 13 * dp, mid - 3 * dp, by + 13 * dp, 2 * dp, 2 * dp, paint);
            c.drawRoundRect(mid + 3 * dp, by - 13 * dp, mid + 10 * dp, by + 13 * dp, 2 * dp, 2 * dp, paint);
        } else {
            triangle(c, mid - 8 * dp, by, 24 * dp, 28 * dp, 1);
        }
        speaker(c, r - 12 * dp, by);
        MediaController.TransportControls t = p.getTransportControls();
        around(mid, by, () -> {
            if (Island.playing(p)) t.pause(); else t.play();
        });
        around(mid - 72 * dp, by, t::skipToPrevious);
        around(mid + 72 * dp, by, t::skipToNext);
        around(r - 12 * dp, by, () -> {
            expand(false);
            island.output();
        });
    }

    // Drawing helpers
    private void fill(int color, float alpha) {
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(color);
        paint.setAlpha((int) (255 * alpha));
    }

    private void spot(RectF where, Runnable press) {
        spots.add(new RectF(where));
        presses.add(press);
    }

    private void around(float x, float y, Runnable press) {
        spot(new RectF(x - 30 * dp, y - 26 * dp, x + 30 * dp, y + 26 * dp), press);
    }

    private void pill(Canvas c, String s, float left, float top, float right, float bottom, int back, int front, Runnable press, float alpha) {
        fill(back, alpha);
        float round = (bottom - top) / 2;
        c.drawRoundRect(left, top, right, bottom, round, round, paint);
        words.setTextSize(13 * dp);
        CharSequence fits = TextUtils.ellipsize(s, words, right - left - 10 * dp, TextUtils.TruncateAt.END);
        label(c, fits.toString(), (left + right) / 2, (top + bottom) / 2, 13, front, Paint.Align.CENTER, alpha);
        if (press != null) spot(new RectF(left, top, right, bottom), press);
    }

    private void picture(Canvas c, Bitmap b, float x, float y, float size, float round, float alpha) {
        bar.set(x, y, x + size, y + size);
        path.reset();
        path.addRoundRect(bar, round, round, Path.Direction.CW);
        c.save();
        c.clipPath(path);
        fill(DARK, alpha);
        c.drawRect(bar, paint);
        paint.setAlpha((int) (255 * alpha));
        paint.setFilterBitmap(true);
        int s = Math.min(b.getWidth(), b.getHeight());
        Rect from = new Rect((b.getWidth() - s) / 2, (b.getHeight() - s) / 2, (b.getWidth() + s) / 2, (b.getHeight() + s) / 2);
        c.drawBitmap(b, from, bar, paint);
        c.restore();
    }

    private void ring(Canvas c, float x, float y, float r, Card card, long now, float alpha) {
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(r * 0.22f);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setColor(0xFF2C2C31);
        paint.setAlpha((int) (255 * alpha));
        c.drawCircle(x, y, r, paint);
        paint.setColor(card.color);
        paint.setAlpha((int) (255 * alpha));
        float start = card.busy ? now % 1000 * 0.36f : -90;
        float sweep = card.busy || card.max <= 0 ? 90 : 360f * card.progress / card.max;
        c.drawArc(x - r, y - r, x + r, y + r, start, sweep, false, paint);
        paint.setStyle(Paint.Style.FILL);
    }

    private void bars(Canvas c, float x, float y, boolean moving, long now, float alpha) {
        fill(VIOLET, alpha);
        for (int i = 0; i < 4; i++) {
            float h = moving ? (float) (3 + 5 * Math.abs(Math.sin(now / 190.0 + i * 1.7))) * dp : 2.5f * dp;
            float bx = x + (i - 2) * 4.4f * dp;
            c.drawRoundRect(bx, y - h, bx + 2.6f * dp, y + h, 1.3f * dp, 1.3f * dp, paint);
        }
    }

    private void skip(Canvas c, float x, float y, int way) {
        triangle(c, x - way * 15 * dp, y, 15 * dp, 20 * dp, way);
        triangle(c, x, y, 15 * dp, 20 * dp, way);
    }

    private void triangle(Canvas c, float x, float y, float w, float h, int way) {
        path.reset();
        path.moveTo(x, y - h / 2);
        path.lineTo(x + way * w, y);
        path.lineTo(x, y + h / 2);
        path.close();
        c.drawPath(path, paint);
    }

    /** The button for where the sound goes. */
    private void speaker(Canvas c, float x, float y) {
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(2 * dp);
        paint.setStrokeCap(Paint.Cap.ROUND);
        c.drawArc(x - 11 * dp, y - 11 * dp, x + 11 * dp, y + 11 * dp, 140, 260, false, paint);
        c.drawArc(x - 6 * dp, y - 6 * dp, x + 6 * dp, y + 6 * dp, 140, 260, false, paint);
        paint.setStyle(Paint.Style.FILL);
        path.reset();
        path.moveTo(x, y + 2 * dp);
        path.lineTo(x + 7 * dp, y + 11 * dp);
        path.lineTo(x - 7 * dp, y + 11 * dp);
        path.close();
        c.drawPath(path, paint);
    }

    private void label(Canvas c, String s, float x, float y, float size, int color, Paint.Align align, float alpha) {
        words.setTextSize(size * dp);
        words.setTypeface(Typeface.DEFAULT);
        words.setTextAlign(align);
        words.setColor(color);
        words.setAlpha((int) (255 * alpha));
        c.drawText(s, x, y - (words.ascent() + words.descent()) / 2, words);
        words.setTextAlign(Paint.Align.LEFT);
    }

    private void line(Canvas c, CharSequence s, float from, float to, float y, float size, int color, boolean bold, float alpha) {
        if (s == null) return;
        words.setTextSize(size * dp);
        words.setTypeface(bold ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        words.setTextAlign(Paint.Align.LEFT);
        words.setColor(color);
        words.setAlpha((int) (255 * alpha));
        String one = s.toString().replace('\n', ' ');
        CharSequence fits = TextUtils.ellipsize(one, words, to - from, TextUtils.TruncateAt.END);
        c.drawText(fits, 0, fits.length(), from, y - (words.ascent() + words.descent()) / 2, words);
    }

    private static String clock(long ms) {
        long s = Math.max(0, ms / 1000);
        String sec = (s % 60 < 10 ? "0" : "") + s % 60;
        if (s < 3600) return s / 60 + ":" + sec;
        return s / 3600 + ":" + (s / 60 % 60 < 10 ? "0" : "") + s / 60 % 60 + ":" + sec;
    }

    private String time(Card c) {
        if (!c.clock) return clock(island.timerLeft + 999);
        long now = System.currentTimeMillis();
        return clock(c.down ? c.when - now + 999 : now - c.when);
    }

    private static long position(MediaController p, long length) {
        PlaybackState s = p.getPlaybackState();
        if (s == null) return 0;
        long at = s.getPosition();
        if (Island.playing(p) && s.getState() != PlaybackState.STATE_BUFFERING) {
            at += (long) ((SystemClock.elapsedRealtime() - s.getLastPositionUpdateTime()) * s.getPlaybackSpeed());
        }
        return Math.max(0, Math.min(length, at));
    }

    @SuppressLint("ClickableViewAccessibility")
    @Override
    public boolean onTouchEvent(MotionEvent e) {
        int what = e.getActionMasked();
        if (what == MotionEvent.ACTION_OUTSIDE) {
            expand(false);
            return true;
        }
        float x = e.getX(), y = e.getY();
        boolean over = what != MotionEvent.ACTION_UP && what != MotionEvent.ACTION_CANCEL;
        face.lookX = over ? Math.max(-1, Math.min(1, (x - getWidth() / 2f) / (getWidth() / 2f))) : 0;
        face.lookY = over ? Math.max(-1, Math.min(1, y / Math.max(1f, getHeight()))) : 0;
        if (what == MotionEvent.ACTION_DOWN) {
            petted = false;
            removeCallbacks(pet);
            if (!wanted) postDelayed(pet, 450);  // hold the pill to give Lumi a cuddle
            downX = e.getRawX();
            downY = e.getRawY();
            if (wanted) {
                expand(true);  // a touch keeps it open
                if (!seek.isEmpty() && x > seek.left - 12 * dp && x < seek.right + 12 * dp && y > seek.top && y < seek.bottom) {
                    removeCallbacks(close);
                    dragging = true;
                }
            }
        }
        if (dragging) {
            drag = Math.max(0, Math.min(1, (x - seek.left) / seek.width()));
            if (what == MotionEvent.ACTION_UP && island.player != null) {
                island.player.getTransportControls().seekTo((long) (drag * seekLength));
            }
            if (what == MotionEvent.ACTION_UP || what == MotionEvent.ACTION_CANCEL) {
                dragging = false;
                expand(true);
            }
            invalidate();
            return true;
        }
        float across = e.getRawX() - downX, down = e.getRawY() - downY;
        if (!over || Math.abs(across) > 16 * dp || Math.abs(down) > 16 * dp) removeCallbacks(pet);
        invalidate();
        if (!wanted && tickle(what, e.getRawX())) return true;
        if (what != MotionEvent.ACTION_UP || petted) return true;
        // Three quick taps on the pill, or on the top of the card it opens, is being poked
        if (Math.abs(across) < 16 * dp && Math.abs(down) < 16 * dp && (!wanted || y < pillHeight() + 8 * dp)) {
            long now = SystemClock.elapsedRealtime();
            pokes = now - pokedAt < 900 ? pokes + 1 : 1;
            pokedAt = now;
            if (pokes >= 3) {
                pokes = 0;
                expand(false);
                react(Face.GRUMPY);
                return true;
            }
        }
        if (!wanted) {
            // Swiping down on the pill still pulls the notifications down
            if (down > 24 * dp) {
                island.performGlobalAction(AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS);
            } else {
                page = 0;
                news = null;
                expand(true);
                shape();
            }
        } else if (down < -24 * dp) {
            expand(false);
        } else if (Math.abs(across) > 40 * dp) {
            if (choosing || coin != null) {
                choosing = false;
                coin = null;
                shape();
            } else if (news == null) {
                int count = cards().size();
                page = (page + (across < 0 ? 1 : count - 1)) % count;
                shape();
            }
        } else {
            for (int i = spots.size() - 1; i >= 0; i--) {
                if (spots.get(i).contains(x, y)) {
                    presses.get(i).run();
                    invalidate();
                    return true;
                }
            }
            if (y < pillHeight() + 8 * dp) expand(false);
        }
        return true;
    }
}
