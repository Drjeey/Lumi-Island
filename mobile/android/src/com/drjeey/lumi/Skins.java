package com.drjeey.lumi;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.DashPathEffect;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.util.Xml;

import org.xmlpull.v1.XmlPullParser;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Lumi's skins, the same drawings as on the PC: build.py packs ui/lumi-skins.js into assets/skins.xml, and the shapes
 * below follow ui/lumi-skins.css. Everything is in Lumi's own 60 x 50 box.
 */
class Skins {
    static final int PEACH = 0xFFFFD9C4;  // Classic, as the phone has always worn it

    static class Skin {
        String id, name;
        int color = PEACH;
        final List<Shape> art = new ArrayList<>();

        /** Machine-like skins and the star have no cheeks. */
        boolean cheeks() {
            return !(id.equals("robot") || id.equals("pixel") || id.equals("hologram") || id.equals("star"));
        }
    }

    private static class Shape {
        final Path path = new Path();
        Integer fill, stroke;
        boolean fillBody, strokeBody;  // these follow the skin's own colour
        float width = 1, fillAlpha = 1, strokeAlpha = 1;
        boolean round;
        float[] dash;
    }

    private static Map<String, Skin> all;
    private static final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private static final Path body = new Path();
    private static final RectF box = new RectF(0, 0, 60, 50);

    static Map<String, Skin> all(Context context) {
        if (all != null) return all;
        all = new LinkedHashMap<>();
        try (InputStream in = context.getAssets().open("skins.xml")) {
            read(in);
        } catch (Exception broken) {
            android.util.Log.w("Lumi", "skins", broken);
        }
        if (!all.containsKey("classic")) {
            Skin classic = new Skin();
            classic.id = "classic";
            classic.name = "Classic";
            all.put(classic.id, classic);
        }
        return all;
    }

    static Skin get(Context context, String id) {
        Skin s = all(context).get(id);
        return s != null ? s : all(context).get("classic");
    }

    private static void read(InputStream in) throws Exception {
        XmlPullParser x = Xml.newPullParser();
        x.setInput(in, "UTF-8");
        Skin skin = null;
        List<Shape> groups = new ArrayList<>();
        for (int what = x.next(); what != XmlPullParser.END_DOCUMENT; what = x.next()) {
            String tag = x.getName();
            if (what == XmlPullParser.END_TAG && "g".equals(tag)) groups.remove(groups.size() - 1);
            if (what != XmlPullParser.START_TAG || "skins".equals(tag)) continue;
            if ("skin".equals(tag)) {
                skin = new Skin();
                skin.id = x.getAttributeValue(null, "id");
                skin.name = x.getAttributeValue(null, "name");
                String color = x.getAttributeValue(null, "color");
                if (color != null && !color.isEmpty()) skin.color = Color.parseColor(color);
                all.put(skin.id, skin);
                continue;
            }
            Shape s = style(x, groups.isEmpty() ? null : groups.get(groups.size() - 1));
            if ("g".equals(tag)) {
                groups.add(s);
                continue;
            }
            if ("path".equals(tag)) {
                parse(x.getAttributeValue(null, "d"), s.path);
            } else if ("circle".equals(tag)) {
                s.path.addCircle(number(x, "cx", 0), number(x, "cy", 0), number(x, "r", 0), Path.Direction.CW);
            } else if ("ellipse".equals(tag)) {
                float cx = number(x, "cx", 0), cy = number(x, "cy", 0), rx = number(x, "rx", 0), ry = number(x, "ry", 0);
                s.path.addOval(new RectF(cx - rx, cy - ry, cx + rx, cy + ry), Path.Direction.CW);
            } else if ("rect".equals(tag)) {
                float left = number(x, "x", 0), top = number(x, "y", 0), round = number(x, "rx", 0);
                s.path.addRoundRect(new RectF(left, top, left + number(x, "width", 0), top + number(x, "height", 0)),
                        round, round, Path.Direction.CW);
            }
            String turn = x.getAttributeValue(null, "transform");
            if (turn != null && turn.startsWith("rotate(")) {
                String[] v = turn.substring(7, turn.length() - 1).trim().split("[ ,]+");
                Matrix m = new Matrix();
                m.setRotate(Float.parseFloat(v[0]), Float.parseFloat(v[1]), Float.parseFloat(v[2]));
                s.path.transform(m);
            }
            if (skin != null) skin.art.add(s);
        }
    }

    /** An element's paint, on top of what its group says. */
    private static Shape style(XmlPullParser x, Shape group) {
        Shape s = new Shape();
        s.fill = Color.BLACK;  // SVG's own default
        if (group != null) {
            s.fill = group.fill;
            s.fillBody = group.fillBody;
        }
        String fill = x.getAttributeValue(null, "fill");
        String stroke = x.getAttributeValue(null, "stroke");
        String kind = x.getAttributeValue(null, "class");
        if (fill != null) {
            s.fill = fill.equals("none") ? null : color(fill);
            s.fillBody = false;
        }
        if (kind != null && kind.contains("skin-part")) {
            s.fillBody = fill == null;
            s.strokeBody = kind.contains("star-body");
        }
        if (stroke != null && !stroke.equals("none")) s.stroke = color(stroke);
        s.width = number(x, "stroke-width", 1);
        s.fillAlpha = number(x, "fill-opacity", 1);
        s.strokeAlpha = number(x, "stroke-opacity", 1);
        s.round = "round".equals(x.getAttributeValue(null, "stroke-linecap"));
        String dash = x.getAttributeValue(null, "stroke-dasharray");
        if (dash != null) {
            String[] v = dash.trim().split("[ ,]+");
            s.dash = new float[]{Float.parseFloat(v[0]), Float.parseFloat(v[v.length - 1])};
        }
        return s;
    }

    private static int color(String c) {
        if (c.length() == 4) c = "#" + c.charAt(1) + c.charAt(1) + c.charAt(2) + c.charAt(2) + c.charAt(3) + c.charAt(3);
        return Color.parseColor(c);
    }

    private static float number(XmlPullParser x, String name, float otherwise) {
        String v = x.getAttributeValue(null, name);
        return v == null ? otherwise : Float.parseFloat(v);
    }

    private static final Pattern PIECE = Pattern.compile("[A-Za-z]|-?(?:\\d*\\.\\d+|\\d+)");

    /** The SVG path commands the drawings use: M L H V C S Q T Z, big and small. */
    private static void parse(String d, Path p) {
        List<String> all = new ArrayList<>();
        for (Matcher m = PIECE.matcher(d); m.find(); ) all.add(m.group());
        float x = 0, y = 0, startX = 0, startY = 0, qx = 0, qy = 0, kx = 0, ky = 0;
        char cmd = 'M', last = ' ';
        int i = 0;
        while (i < all.size()) {
            if (Character.isLetter(all.get(i).charAt(0))) cmd = all.get(i++).charAt(0);
            char c = Character.toUpperCase(cmd);
            boolean rel = Character.isLowerCase(cmd);
            float ox = rel ? x : 0, oy = rel ? y : 0;
            if (c == 'Z') {
                p.close();
                x = startX;
                y = startY;
            } else if (c == 'M' || c == 'L') {
                x = ox + Float.parseFloat(all.get(i++));
                y = oy + Float.parseFloat(all.get(i++));
                if (c == 'M') {
                    p.moveTo(x, y);
                    startX = x;
                    startY = y;
                    cmd = rel ? 'l' : 'L';  // more pairs after a move are lines
                } else {
                    p.lineTo(x, y);
                }
            } else if (c == 'H') {
                x = ox + Float.parseFloat(all.get(i++));
                p.lineTo(x, y);
            } else if (c == 'V') {
                y = oy + Float.parseFloat(all.get(i++));
                p.lineTo(x, y);
            } else if (c == 'C' || c == 'S') {
                float[] v = new float[6];
                int from = 0;
                if (c == 'S') {  // its first handle mirrors the last curve's second
                    v[0] = last == 'C' || last == 'S' ? 2 * x - kx : x;
                    v[1] = last == 'C' || last == 'S' ? 2 * y - ky : y;
                    from = 2;
                }
                for (int n = from; n < 6; n++) v[n] = Float.parseFloat(all.get(i++)) + (n % 2 == 0 ? ox : oy);
                p.cubicTo(v[0], v[1], v[2], v[3], v[4], v[5]);
                kx = v[2];
                ky = v[3];
                x = v[4];
                y = v[5];
            } else if (c == 'Q' || c == 'T') {
                if (c == 'Q') {
                    qx = ox + Float.parseFloat(all.get(i++));
                    qy = oy + Float.parseFloat(all.get(i++));
                } else {  // carries on the last curve, mirrored
                    qx = last == 'Q' || last == 'T' ? 2 * x - qx : x;
                    qy = last == 'Q' || last == 'T' ? 2 * y - qy : y;
                }
                x = ox + Float.parseFloat(all.get(i++));
                y = oy + Float.parseFloat(all.get(i++));
                p.quadTo(qx, qy, x, y);
            } else {
                return;  // a command the drawings don't use
            }
            last = c;
        }
    }

    /** Lumi's body and what the skin adds, to fill the oval from (x - r, y - 0.86r) to (x + r, y + 0.86r). */
    static void draw(Canvas c, Skin skin, float x, float y, float r, boolean rosy, int cheek, int cheekAlpha) {
        c.save();
        c.translate(x - r, y - r * 0.86f);
        c.scale(r / 30, r * 0.86f / 25);
        shape(c, skin);
        if (rosy && skin.cheeks()) {
            fill(cheek, cheekAlpha / 255f);
            c.drawOval(6.6f, 28, 18, 34, paint);
            c.drawOval(42, 28, 53.4f, 34, paint);
        }
        for (Shape s : skin.art) {
            if (s.fill != null || s.fillBody) {
                fill(s.fillBody ? skin.color : s.fill, s.fillAlpha);
                c.drawPath(s.path, paint);
            }
            if (s.stroke != null || s.strokeBody) {
                paint.setStyle(Paint.Style.STROKE);
                paint.setStrokeWidth(s.width);
                paint.setStrokeCap(s.round ? Paint.Cap.ROUND : Paint.Cap.BUTT);
                paint.setStrokeJoin(Paint.Join.ROUND);
                paint.setColor(s.strokeBody ? skin.color : s.stroke);
                paint.setAlpha((int) (paint.getAlpha() * s.strokeAlpha));
                if (s.dash != null) paint.setPathEffect(new DashPathEffect(s.dash, 0));
                c.drawPath(s.path, paint);
                paint.setPathEffect(null);
            }
        }
        c.restore();
    }

    private static void shape(Canvas c, Skin skin) {
        if (skin.id.equals("star")) return;  // its body is part of the drawing
        body.reset();
        fill(skin.color, 1);
        switch (skin.id) {
            case "classic":
                body.addOval(box, Path.Direction.CW);
                break;
            case "robot":
                body.addRoundRect(box, 13, 13, Path.Direction.CW);
                break;
            case "pixel":  // stepped corners, from two bars
                body.addRect(0, 4, 60, 46, Path.Direction.CW);
                body.addRect(4, 0, 56, 50, Path.Direction.CW);
                body.setFillType(Path.FillType.WINDING);
                break;
            case "bear": corners(50, 50, 46, 46, 54, 54, 46, 46); break;
            case "hologram": corners(50, 50, 40, 40, 58, 58, 42, 42); break;
            case "cloud": corners(46, 46, 46, 46, 46, 46, 46, 46); break;
            case "slime": corners(48, 52, 44, 44, 72, 72, 28, 28); break;
            case "sprout": corners(50, 50, 48, 48, 42, 42, 58, 58); break;
            case "gingerbread": corners(48, 48, 48, 48, 48, 48, 48, 48); break;
            case "pumpkin": corners(48, 48, 46, 46, 52, 52, 48, 48); break;
            default: corners(55, 45, 42, 58, 58, 48, 52, 42);
        }
        c.drawPath(body, paint);
        if (skin.id.equals("hologram")) {
            c.save();
            c.clipPath(body);
            fill(0xFFFFFFFF, 0.34f);
            for (int y = 1; y < 50; y += 4) c.drawRect(0, y, 60, y + 1, paint);
            c.restore();
            fill(0xFF3FBFC0, 1);
            c.drawOval(10, 51, 50, 56, paint);
        } else if (skin.id.equals("jumper")) {
            c.save();
            c.clipPath(body);
            fill(0xFFC8343A, 1);
            c.drawRect(0, 37.5f, 60, 50, paint);
            fill(0xFFA82A30, 1);
            c.drawRect(0, 35, 60, 37.5f, paint);
            fill(0xFF2E8B57, 1);
            c.drawRect(0, 40.5f, 60, 44.5f, paint);
            fill(0xFFFFFFFF, 1);
            for (int x = 4; x < 60; x += 6) c.drawCircle(x, 42.5f, 1.2f, paint);
            fill(0xFF000000, 0.2f);
            for (int x = 0; x < 60; x += 4) c.drawRect(x, 46, x + 1, 50, paint);
            c.restore();
        }
    }

    /** CSS border-radius in percent: across for top left, top right, bottom right, bottom left, then down. */
    private static void corners(float a, float b, float c, float d, float e, float f, float g, float h) {
        body.addRoundRect(box, new float[]{a * .6f, e * .5f, b * .6f, f * .5f, c * .6f, g * .5f, d * .6f, h * .5f},
                Path.Direction.CW);
    }

    private static void fill(int color, float alpha) {
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(color);
        paint.setAlpha((int) (paint.getAlpha() * alpha));
    }
}
