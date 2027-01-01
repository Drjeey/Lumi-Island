package com.drjeey.lumi;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Prices for four coins from CoinGecko's free service. Only asked for while you are looking at them, or showing one in
 * the pill; the request names the coins and nothing about you.
 */
class Coins {
    private static final String URL_ = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd"
            + "&ids=bitcoin,ethereum,solana,worldcoin-wld&sparkline=true&price_change_percentage=24h";

    static class Coin {
        final String id, symbol, name, mark;
        final int color;
        double price, change;        // change over 24 hours, in percent
        float[] week = new float[0];  // the last 7 days, hourly

        private Coin(String id, String symbol, String name, String mark, int color) {
            this.id = id;
            this.symbol = symbol;
            this.name = name;
            this.mark = mark;
            this.color = color;
        }
    }

    static final Coin[] ALL = {
            new Coin("bitcoin", "BTC", "Bitcoin", "₿", 0xFFF7931A),
            new Coin("ethereum", "ETH", "Ethereum", "Ξ", 0xFF627EEA),
            new Coin("solana", "SOL", "Solana", "S", 0xFF9945FF),
            new Coin("worldcoin-wld", "WLD", "Worldcoin", "W", 0xFF55555E)};

    static long at;            // when the prices were last fetched, 0 for never
    static boolean failed;
    private static boolean loading, loaded;
    private static long tried;

    static Coin find(String id) {
        for (Coin c : ALL) if (c.id.equals(id)) return c;
        return null;
    }

    /** Fetches again if what there is has got older than this. after runs on the main thread. */
    static void refresh(Context context, long olderThan, Runnable after) {
        SharedPreferences store = context.getSharedPreferences("lumi", 0);
        if (!loaded) {  // the last prices seen, for when there is no internet
            loaded = true;
            if (read(store.getString("coins", "[]"))) at = store.getLong("coinsAt", 0);
        }
        long now = System.currentTimeMillis();
        if (loading || now - at < olderThan || now - tried < 60_000) return;  // the free service limits how often
        loading = true;
        tried = now;
        new Thread(() -> {
            String json = get();
            new Handler(Looper.getMainLooper()).post(() -> {
                loading = false;
                failed = json == null || !read(json);
                if (!failed) {
                    at = System.currentTimeMillis();
                    store.edit().putString("coins", json).putLong("coinsAt", at).apply();
                }
                after.run();
            });
        }).start();
    }

    private static String get() {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(URL_).openConnection();
            c.setConnectTimeout(8000);
            c.setReadTimeout(8000);
            c.setRequestProperty("User-Agent", "Lumi");
            c.setRequestProperty("Accept", "application/json");
            if (c.getResponseCode() != 200) return null;
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream all = new ByteArrayOutputStream();
                byte[] some = new byte[8192];
                for (int n; (n = in.read(some)) > 0 && all.size() < 1_000_000; ) all.write(some, 0, n);
                return all.toString("UTF-8");
            }
        } catch (IOException offline) {
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static boolean read(String json) {
        try {
            JSONArray a = new JSONArray(json);
            boolean any = false;
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                Coin coin = find(o.getString("id"));
                if (coin == null || o.isNull("current_price")) continue;
                coin.price = o.getDouble("current_price");
                coin.change = o.optDouble("price_change_percentage_24h", 0);
                JSONObject line = o.optJSONObject("sparkline_in_7d");
                JSONArray week = line == null ? null : line.optJSONArray("price");
                if (week != null) {
                    float[] v = new float[week.length()];
                    for (int n = 0; n < v.length; n++) v[n] = (float) week.optDouble(n, coin.price);
                    coin.week = v;
                }
                any = true;
            }
            return any;
        } catch (JSONException broken) {
            return false;
        }
    }

    static String money(double v) {
        return String.format(Locale.US, v >= 1000 ? "$%,.0f" : v >= 1 ? "$%,.2f" : "$%.4f", v);
    }

    static String percent(double v) {
        return String.format(Locale.US, "%+.2f%%", v);
    }

    static String ago() {
        if (at == 0) return "";
        long m = (System.currentTimeMillis() - at) / 60_000;
        return m < 1 ? "just now" : m < 60 ? m + "m ago" : m < 2880 ? m / 60 + "h ago" : m / 1440 + "d ago";
    }
}
