package nl.mikem.murart;

import java.io.*;
import java.net.*;
import java.util.*;

/** Перенос прогресса между двумя устройствами в одной сети Wi-Fi. Без Android-классов, чтобы проверять на компьютере. */
final class Sync {
    static final int PORT = 8765, MAX = 200000;
    interface Done { void on(boolean ok, String text); }
    private volatile ServerSocket server;

    static Inet4Address test;

    static Inet4Address own() {
        if (test != null) return test;
        Inet4Address any = null;
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses()))
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) {
                        String s = n.getName();
                        if (s.startsWith("wlan") || s.startsWith("eth")) return (Inet4Address) a;
                        if (!s.startsWith("tun") && !s.startsWith("rmnet")) any = (Inet4Address) a;
                    }
            }
        } catch (Exception e) { }
        return any;
    }

    /** Возвращает код из 5 цифр: последний октет адреса и две случайные цифры. */
    String host(final String mine, final Done done) {
        stop();
        final Inet4Address me = own();
        if (me == null) return "";
        final String pin = String.format(Locale.ROOT, "%02d", new java.security.SecureRandom().nextInt(100));
        final ServerSocket s;
        try { s = new ServerSocket(); s.setReuseAddress(true); s.bind(new InetSocketAddress(me, PORT)); s.setSoTimeout(600000); }
        catch (IOException e) { return ""; }
        server = s;
        Thread t = new Thread(new Runnable() { public void run() {
            int wrong = 0;
            while (server == s) {
                Socket c = null;
                try {
                    c = s.accept(); c.setSoTimeout(8000);
                    DataInputStream in = new DataInputStream(new BufferedInputStream(c.getInputStream()));
                    String p = in.readUTF();
                    DataOutputStream out = new DataOutputStream(c.getOutputStream());
                    if (!p.equals("murart1:" + pin)) { out.writeInt(-1); out.flush(); if (++wrong >= 5) { if (server == s) { stop(); done.on(false, ""); } return; } continue; }
                    String theirs = read(in);
                    write(out, mine); out.flush();
                    if (server == s) { stop(); done.on(true, theirs); }
                    return;
                } catch (SocketTimeoutException e) { if (c == null) { if (server == s) { stop(); done.on(false, ""); } return; }
                } catch (IOException e) { if (server != s) return;
                } finally { if (c != null) try { c.close(); } catch (IOException e) { } }
            }
        } });
        t.setDaemon(true); t.start();
        return String.format(Locale.ROOT, "%03d", me.getAddress()[3] & 255) + pin;
    }

    void stop() { ServerSocket s = server; server = null; if (s != null) try { s.close(); } catch (IOException e) { } }

    static void join(final String code, final String mine, final Done done) {
        Thread t = new Thread(new Runnable() { public void run() {
            Socket c = new Socket();
            try {
                Inet4Address me = own();
                if (me == null || !code.matches("\\d{5}")) { done.on(false, ""); return; }
                byte[] b = me.getAddress(); int last = Integer.parseInt(code.substring(0, 3));
                if (last > 255) { done.on(false, ""); return; }
                b[3] = (byte) last;
                c.connect(new InetSocketAddress(InetAddress.getByAddress(b), PORT), 5000); c.setSoTimeout(8000);
                DataOutputStream out = new DataOutputStream(new BufferedOutputStream(c.getOutputStream()));
                out.writeUTF("murart1:" + code.substring(3)); write(out, mine); out.flush();
                String r = read(new DataInputStream(new BufferedInputStream(c.getInputStream())));
                done.on(true, r);
            } catch (Exception e) { done.on(false, ""); }
            finally { try { c.close(); } catch (IOException e) { } }
        } });
        t.setDaemon(true); t.start();
    }

    private static void write(DataOutputStream o, String s) throws IOException { byte[] b = s.getBytes("UTF-8"); o.writeInt(b.length); o.write(b); }
    private static String read(DataInputStream i) throws IOException {
        int n = i.readInt(); if (n < 0 || n > MAX) throw new IOException("size");
        byte[] b = new byte[n]; i.readFully(b); return new String(b, "UTF-8");
    }
}
