package com.drjeey.lumi;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

/**
 * The encrypted link to Lumi on the PC (lumi/phone_link.py), open while the app is on screen.
 * It trusts exactly one certificate: the one whose fingerprint was in the QR code.
 */
class Link {
    interface Listener {
        /** kind: on, off, state, paired, removed or fail. Called on the main thread. */
        void link(String kind, String data);
    }

    private static final int TRY_MS = 2500, QUIET_MS = 25000, PING_S = 10;
    private final SharedPreferences saved;
    private final Listener listener;
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile Thread runner;
    private volatile Uri code;  // a QR code waiting to be used
    private volatile LinkedBlockingQueue<String> out;
    private volatile Socket open;

    Link(Context c, Listener listener) {
        saved = c.getSharedPreferences("link", Context.MODE_PRIVATE);
        this.listener = listener;
    }

    String pc() {
        return saved.contains("key") ? saved.getString("pc", "your PC") : "";
    }

    static boolean isCode(Uri u) {
        return u != null && u.isHierarchical() && "lumi".equals(u.getScheme()) && "pair".equals(u.getHost())
                && u.getQueryParameter("h") != null && u.getQueryParameter("p") != null
                && u.getQueryParameter("f") != null && u.getQueryParameter("s") != null;
    }

    synchronized void pair(Uri scanned) {
        code = scanned;
        if (runner != null) {
            stop();
            start();
        }
    }

    synchronized void start() {
        if (runner != null || (code == null && !saved.contains("key"))) return;
        runner = new Thread(this::run, "lumi-link");
        runner.start();
    }

    synchronized void stop() {
        Thread t = runner;
        runner = null;
        if (t != null) t.interrupt();
        Socket s = open;
        if (s != null) new Thread(() -> close(s)).start();  // closing TLS writes, which the main thread may not
    }

    void forget() {
        stop();
        code = null;
        saved.edit().clear().apply();
    }

    void send(String message) {
        LinkedBlockingQueue<String> q = out;
        if (q == null) return;
        // Presses that Wi-Fi held up are old news: only the newest few still matter
        if (q.size() > 6) q.removeIf(m -> m.startsWith("{\"t\":\"pad\",\"b\""));
        q.offer(message);
    }

    private boolean current() {
        return runner == Thread.currentThread();
    }

    private void tell(String kind, String data) {
        Thread me = Thread.currentThread();
        main.post(() -> {
            // the last words of a link that has just ended still count, unless a new one is running
            if (runner == me || runner == null && !"on".equals(kind) && !"state".equals(kind)) listener.link(kind, data);
        });
    }

    private void run() {
        int failures = 0;
        while (current()) {
            Uri pairing = code;
            code = null;
            boolean met = pairing != null ? meet(pairing) : visit();
            if (pairing != null && !met && !saved.contains("key")) break;
            failures = met ? 0 : failures + 1;
            try {
                Thread.sleep(Math.min(15000, 1000 + failures * 2000L));
            } catch (InterruptedException stopped) {
                break;
            }
        }
        synchronized (this) {
            if (current()) runner = null;
        }
    }

    private boolean meet(Uri u) {
        try {
            JSONObject first = new JSONObject().put("t", "pair").put("secret", u.getQueryParameter("s")).put("name", Build.MODEL);
            int port = Integer.parseInt(u.getQueryParameter("p"));
            for (String host : u.getQueryParameter("h").split(",")) {
                if (!current()) return false;
                try {
                    return talk(host, port, u.getQueryParameter("f"), first, u);
                } catch (Removed gone) {
                    removed();
                    return false;
                } catch (Refused no) {
                    tell("fail", "That code has expired. Show a new one on the PC.");
                    return false;
                } catch (IOException | GeneralSecurityException next) {
                    // try the PC's next address
                }
            }
        } catch (JSONException | NumberFormatException bad) {
            // falls through
        }
        tell("fail", "I can't reach the PC. Are both on the same Wi-Fi?");
        return false;
    }

    private boolean visit() {
        String id = saved.getString("id", ""), print = saved.getString("print", "");
        int port = saved.getInt("port", 0);
        List<String> hosts = new ArrayList<>();
        Collections.addAll(hosts, saved.getString("hosts", "").split(","));
        for (int i = 0; i <= hosts.size() && current(); i++) {
            String host = i < hosts.size() ? hosts.get(i) : find(id, port);
            if (host == null || host.isEmpty()) continue;
            try {
                return talk(host, port, print, new JSONObject().put("t", "hello").put("id", id).put("key", saved.getString("key", "")), null);
            } catch (Refused no) {
                removed();
                return false;
            } catch (IOException | GeneralSecurityException | JSONException next) {
                // try the next address, then ask the network
            }
        }
        return false;
    }

    private static class Refused extends IOException { }

    /** The PC let us in earlier and has now removed this phone. */
    private static class Removed extends Refused { }

    private void removed() {
        saved.edit().clear().apply();
        tell("removed", "");
        main.post(this::stop);
    }

    /** Signs in and stays until the link ends. True once the PC has accepted us. */
    private boolean talk(String host, int port, String print, JSONObject first, Uri pairing)
            throws IOException, GeneralSecurityException, JSONException {
        Socket plain = new Socket();
        open = plain;
        boolean met = false;
        LinkedBlockingQueue<String> mine = new LinkedBlockingQueue<>(64);
        Thread writer = null;
        try {
            plain.connect(new InetSocketAddress(host, port), TRY_MS);
            plain.setSoTimeout(6000);
            plain.setTcpNoDelay(true);
            SSLSocket s = (SSLSocket) trusting(print).getSocketFactory().createSocket(plain, host, port, true);
            open = s;
            s.startHandshake();
            OutputStream to = s.getOutputStream();
            write(to, first.toString());
            BufferedReader from = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
            String line = from.readLine();
            if (line == null) throw new IOException("closed");
            JSONObject answer = new JSONObject(line);
            String kind = answer.optString("t");
            if ("no".equals(kind)) throw new Refused();
            if (pairing != null && "paired".equals(kind)) {
                saved.edit().clear().putString("id", answer.getString("id")).putString("key", answer.getString("key"))
                        .putString("pc", answer.optString("pc", "your PC")).putString("print", print)
                        .putString("hosts", pairing.getQueryParameter("h")).putInt("port", port).commit();
                tell("paired", answer.optString("pc"));
            } else if (pairing != null || !"welcome".equals(kind)) {
                throw new IOException("unexpected answer");
            }
            met = true;
            remember(host);
            if (!current()) return true;
            out = mine;
            writer = new Thread(() -> {
                try {
                    while (true) {
                        String next = mine.poll(PING_S, TimeUnit.SECONDS);
                        write(to, next == null ? "{\"t\":\"ping\"}" : next);
                    }
                } catch (InterruptedException | IOException over) {
                    close(s);
                }
            }, "lumi-link-out");
            writer.start();
            s.setSoTimeout(QUIET_MS);
            s.setTcpNoDelay(true);
            tell("on", pc());
            while (current() && (line = from.readLine()) != null) {
                kind = new JSONObject(line).optString("t");
                if ("state".equals(kind) || "pad".equals(kind)) tell(kind, line);
                else if ("removed".equals(kind)) throw new Removed();
            }
        } catch (IOException | JSONException over) {
            if (!met || over instanceof Removed) throw over;
        } finally {
            if (out == mine) out = null;
            if (writer != null) writer.interrupt();
            close(open);
            if (met) tell("off", "");
        }
        return met;
    }

    /** The address that worked goes first next time. */
    private void remember(String host) {
        List<String> hosts = new ArrayList<>();
        hosts.add(host);
        for (String h : saved.getString("hosts", "").split(",")) if (!h.isEmpty() && !hosts.contains(h) && hosts.size() < 5) hosts.add(h);
        saved.edit().putString("hosts", String.join(",", hosts)).apply();
    }

    /** Asks the network where the PC is now. The certificate still has to match, so a wrong answer does no harm. */
    private String find(String id, int port) {
        if (id.isEmpty() || port == 0) return null;
        try (DatagramSocket s = new DatagramSocket()) {
            s.setBroadcast(true);
            s.setSoTimeout(1200);
            byte[] ask = ("lumi? " + id).getBytes(StandardCharsets.UTF_8);
            List<InetAddress> everyone = new ArrayList<>();
            everyone.add(InetAddress.getByName("255.255.255.255"));
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getBroadcast() != null) everyone.add(a.getBroadcast());
            }
            for (InetAddress a : everyone) {
                try {
                    s.send(new DatagramPacket(ask, ask.length, a, port));
                } catch (IOException unreachable) {
                    // some networks have no broadcast
                }
            }
            DatagramPacket got = new DatagramPacket(new byte[256], 256);
            s.receive(got);
            String said = new String(got.getData(), 0, got.getLength(), StandardCharsets.UTF_8);
            return said.equals("lumi! " + id) ? got.getAddress().getHostAddress() : null;
        } catch (IOException nobody) {
            return null;
        }
    }

    private static void write(OutputStream to, String line) throws IOException {
        to.write((line + "\n").getBytes(StandardCharsets.UTF_8));
        to.flush();
    }

    private static void close(Socket s) {
        try {
            if (s != null) s.close();
        } catch (IOException gone) {
            // already closed
        }
    }

    private static SSLContext trusting(String print) throws GeneralSecurityException {
        byte[] wanted;
        try {
            wanted = Base64.decode(print, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP);
        } catch (IllegalArgumentException bad) {
            throw new GeneralSecurityException(bad);
        }
        SSLContext c = SSLContext.getInstance("TLS");
        c.init(null, new TrustManager[]{new X509TrustManager() {
            @Override
            public void checkClientTrusted(X509Certificate[] chain, String type) throws CertificateException {
                throw new CertificateException();
            }

            @Override
            public void checkServerTrusted(X509Certificate[] chain, String type) throws CertificateException {
                try {
                    byte[] found = MessageDigest.getInstance("SHA-256").digest(chain[0].getEncoded());
                    if (wanted.length != 32 || !MessageDigest.isEqual(found, wanted)) throw new CertificateException("not the paired PC");
                } catch (GeneralSecurityException e) {
                    throw e instanceof CertificateException ? (CertificateException) e : new CertificateException(e);
                }
            }

            @Override
            public X509Certificate[] getAcceptedIssuers() {
                return new X509Certificate[0];
            }
        }}, null);
        return c;
    }
}
