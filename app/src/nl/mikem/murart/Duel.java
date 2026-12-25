package nl.mikem.murart;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

/**
 * Игра для двоих: маленький веб-сервер, который отдаёт телефонам страницу и передаёт ходы.
 * Правила живут на странице телевизора, здесь только связь. Без Android-классов, чтобы проверять на компьютере.
 */
final class Duel {
    static final int PORT = 8770, SEATS = 2, LINKS = 24;
    interface Files { InputStream open(String path) throws IOException; }
    interface Ui { void on(String id, String json); }
    private static final class Seat { String state = "{}"; long v = 1, at = now(), seen = now(); int polls; boolean on = true; }

    private final Files files; private final Ui ui;
    private final Map<String, Seat> seats = new LinkedHashMap<String, Seat>();
    private final Semaphore links = new Semaphore(LINKS);
    private ServerSocket server; private ExecutorService pool; private String pin = "";
    Duel(Files f, Ui u) { files = f; ui = u; }

    static long now() { return System.nanoTime() / 1000000L; }

    /** Возвращает «адрес:порт:код» или пустую строку, если сети нет. */
    synchronized String open() {
        close();
        Inet4Address me = Sync.own();
        if (me == null) return "";
        ServerSocket s = null; int port = PORT;
        for (; port < PORT + 10 && s == null; port++)
            try { s = new ServerSocket(); s.setReuseAddress(true); s.bind(new InetSocketAddress(me, port)); }
            catch (IOException e) { try { if (s != null) s.close(); } catch (IOException x) { } s = null; }
        if (s == null) return "";
        port--;
        pin = String.format(Locale.ROOT, "%04d", new java.security.SecureRandom().nextInt(10000));
        server = s; pool = Executors.newCachedThreadPool(new ThreadFactory() {
            public Thread newThread(Runnable r) { Thread t = new Thread(r); t.setDaemon(true); return t; } });
        final ServerSocket me2 = s; final ExecutorService p = pool;
        p.execute(new Runnable() { public void run() { accept(me2, p); } });
        p.execute(new Runnable() { public void run() { watch(me2); } });
        return me.getHostAddress() + ":" + port + ":" + pin;
    }
    synchronized void close() {
        ServerSocket s = server; server = null; seats.clear(); notifyAll();
        if (s != null) try { s.close(); } catch (IOException e) { }
        if (pool != null) { pool.shutdownNow(); pool = null; }
    }
    /** Новое состояние для телефона. */
    synchronized void push(String id, String json) {
        Seat s = seats.get(id); if (s == null) return;
        s.state = json; s.v++; s.at = now(); notifyAll();
    }
    synchronized void drop(String id) { if (seats.remove(id) != null) notifyAll(); }
    private synchronized boolean live(ServerSocket s) { return server == s; }

    private void accept(ServerSocket s, ExecutorService p) {
        while (live(s)) try {
            final Socket c = s.accept();
            if (!links.tryAcquire()) { c.close(); continue; }
            try { p.execute(new Runnable() { public void run() { try { serve(c); } finally { links.release(); } } }); }
            catch (RejectedExecutionException e) { links.release(); c.close(); }
        } catch (IOException e) { if (!live(s)) return; try { Thread.sleep(100); } catch (InterruptedException x) { return; } }
    }
    /** Следит, кто на связи: экран телефона мог погаснуть. */
    private void watch(ServerSocket s) {
        while (live(s)) {
            try { Thread.sleep(500); } catch (InterruptedException e) { return; }
            List<String> ch = new ArrayList<String>();
            synchronized (this) {
                if (server != s) return;
                for (Map.Entry<String, Seat> e : seats.entrySet()) {
                    Seat x = e.getValue(); boolean on = x.polls > 0 || now() - x.seen < 5000;
                    if (on != x.on) { x.on = on; ch.add(e.getKey()); ch.add("{\"t\":\"link\",\"on\":" + on + "}"); }
                }
            }
            for (int i = 0; i < ch.size(); i += 2) ui.on(ch.get(i), ch.get(i + 1));
        }
    }

    private void serve(Socket c) {
        try {
            c.setSoTimeout(10000);
            InputStream in = new BufferedInputStream(c.getInputStream());
            String[] a = line(in).split(" "); if (a.length < 2) return;
            int len = 0;
            for (int i = 0; i < 60; i++) { String h = line(in); if (h.isEmpty()) break;
                if (h.toLowerCase(Locale.ROOT).startsWith("content-length:")) len = Integer.parseInt(h.substring(15).trim()); }
            int m = a[1].indexOf('?'); String path = m < 0 ? a[1] : a[1].substring(0, m);
            Map<String, String> q = new HashMap<String, String>();
            if (m >= 0) for (String kv : a[1].substring(m + 1).split("&")) { int e = kv.indexOf('='); if (e > 0) q.put(kv.substring(0, e), kv.substring(e + 1)); }
            if (path.equals("/api/state") || path.equals("/api/in")) {
                String id = q.get("id") == null ? "" : q.get("id");
                if (!id.matches("[a-z0-9]{8,40}")) { send(c, "400 Bad", "text/plain", new byte[0]); return; }
                if (!pin.equals(q.get("k"))) { Thread.sleep(400); send(c, "403 No", "text/plain", new byte[0]); return; }
                if (path.endsWith("state")) { state(c, id, q.get("v")); return; }
                if (!a[0].equals("POST") || len < 1 || len > 2000) { send(c, "400 Bad", "text/plain", new byte[0]); return; }
                byte[] b = new byte[len]; int n = 0, r; while (n < len && (r = in.read(b, n, len - n)) > 0) n += r;
                String body = new String(b, 0, n, StandardCharsets.UTF_8); boolean full = false;
                synchronized (this) {
                    Seat s = seats.get(id);
                    if (s == null) {
                        // место того, кто давно ушёл, достаётся новому
                        if (seats.size() >= SEATS) for (Iterator<Map.Entry<String, Seat>> it = seats.entrySet().iterator(); it.hasNext(); ) {
                            Map.Entry<String, Seat> e = it.next();
                            if (e.getValue().polls == 0 && now() - e.getValue().seen > 15000) { it.remove(); break; } }
                        if (seats.size() >= SEATS) full = true; else { seats.put(id, s = new Seat()); }
                    }
                    if (s != null) s.seen = now();
                }
                if (full) { send(c, "409 Full", "text/plain", new byte[0]); return; }
                ui.on(id, body);
                send(c, "200 OK", "application/json", "{}".getBytes("UTF-8"));
                return;
            }
            String f = path.equals("/") ? "duel.html" : path.substring(1);
            if (!f.matches("duel\\.(html|js|css)|fonts/[a-z0-9-]+\\.woff2")) { send(c, "404 No", "text/plain", new byte[0]); return; }
            ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
            try { InputStream s = files.open(f); try { while ((n = s.read(b)) > 0) o.write(b, 0, n); } finally { s.close(); } }
            catch (IOException e) { send(c, "404 No", "text/plain", new byte[0]); return; }
            send(c, "200 OK", f.endsWith("html") ? "text/html; charset=utf-8" : f.endsWith("js") ? "text/javascript; charset=utf-8" : f.endsWith("css") ? "text/css; charset=utf-8" : "font/woff2", o.toByteArray());
        } catch (Exception e) { // телефон закрыл страницу
        } finally { try { c.close(); } catch (IOException e) { } }
    }
    /** Ждёт до 4 секунд, пока состояние не изменится. */
    private void state(Socket c, String id, String seen) throws Exception {
        String r;
        synchronized (this) {
            Seat s = seats.get(id);
            if (s == null) r = null;
            else {
                s.polls++; long until = now() + 4000;
                try { while (seats.get(id) == s && String.valueOf(s.v).equals(seen) && now() < until) wait(Math.max(1, until - now())); }
                finally { s.polls--; s.seen = now(); }
                r = seats.get(id) != s ? null : "{\"v\":" + s.v + ",\"age\":" + (now() - s.at) + ",\"s\":" + s.state + "}";
            }
        }
        if (r == null) send(c, "410 Gone", "text/plain", new byte[0]); else send(c, "200 OK", "application/json; charset=utf-8", r.getBytes("UTF-8"));
    }
    private static String line(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder(); int ch;
        while ((ch = in.read()) >= 0 && ch != '\n') { if (ch != '\r') b.append((char) ch); if (b.length() > 4000) throw new IOException("long"); }
        return b.toString();
    }
    private static void send(Socket c, String code, String type, byte[] b) throws IOException {
        OutputStream o = c.getOutputStream();
        o.write(("HTTP/1.1 " + code + "\r\nContent-Type: " + type + "\r\nContent-Length: " + b.length + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n").getBytes("ISO-8859-1"));
        o.write(b); o.flush();
    }
}
