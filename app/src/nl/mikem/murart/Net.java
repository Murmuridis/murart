package nl.mikem.murart;

import java.io.*;
import java.net.*;
import java.security.MessageDigest;

/** Загрузка по сети без Android-классов. */
final class Net {
    interface Progress { void on(int percent); }

    static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(12000); c.setReadTimeout(20000); c.setUseCaches(false);
        c.setRequestProperty("User-Agent", "MurArt");
        if (c.getResponseCode() != 200) { int k = c.getResponseCode(); c.disconnect(); throw new IOException("HTTP " + k); }
        return c;
    }
    static String text(String url) throws IOException {
        HttpURLConnection c = open(url);
        try {
            InputStream in = c.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[4096]; int n;
            while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > 65536) throw new IOException("size"); }
            return o.toString("UTF-8");
        } finally { c.disconnect(); }
    }
    /** Скачивает файл и сверяет SHA-256. При несовпадении файл удаляется. */
    static void file(String url, File to, String sha, Progress p) throws Exception {
        HttpURLConnection c = open(url);
        boolean ok = false;
        try {
            int len = c.getContentLength(), last = -1; long sum = 0;
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            InputStream in = c.getInputStream(); OutputStream o = new FileOutputStream(to); byte[] b = new byte[65536]; int n;
            try {
                while ((n = in.read(b)) > 0) {
                    o.write(b, 0, n); d.update(b, 0, n); sum += n;
                    if (sum > 300000000L) throw new IOException("size");
                    int k = len > 0 ? (int) (sum * 100 / len) : 0;
                    if (k != last) { last = k; p.on(k); }
                }
            } finally { o.close(); }
            StringBuilder h = new StringBuilder(); for (byte x : d.digest()) h.append(String.format("%02x", x & 255));
            if (!h.toString().equalsIgnoreCase(sha)) throw new IOException("sha256");
            ok = true;
        } finally { c.disconnect(); if (!ok) to.delete(); }
    }
}
