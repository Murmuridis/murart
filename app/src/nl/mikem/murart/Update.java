package nl.mikem.murart;

import android.app.PendingIntent;
import android.content.*;
import android.content.pm.*;
import android.os.Build;
import java.io.*;
import org.json.JSONObject;

/** Обновление из приложения: version.json и APK лежат в последнем релизе на GitHub. */
final class Update {
    static final String BASE = "https://github.com/Murmuridis/murart/releases/latest/download/";
    static final String ACTION = "nl.mikem.murart.INSTALL";
    interface Ui { void on(String state, String name, int percent); }
    private final Context c; private final Ui ui;
    private volatile boolean busy;
    private String name = "", sha = "";
    Update(Context c, Ui ui) { this.c = c; this.ui = ui; }

    static PackageInfo info(Context c) {
        try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0); } catch (Exception e) { return new PackageInfo(); }
    }
    void check() {
        if (busy) return; busy = true;
        new Thread(new Runnable() { public void run() {
            try {
                JSONObject j = new JSONObject(Net.text(BASE + "version.json"));
                name = j.getString("name"); sha = j.getString("sha256");
                ui.on(j.getInt("code") > info(c).versionCode ? "new" : "last", name, 0);
            } catch (Exception e) { ui.on("fail", "", 0); }
            finally { busy = false; }
        } }).start();
    }
    void install() {
        if (busy || sha.isEmpty()) return; busy = true;
        new Thread(new Runnable() { public void run() {
            File f = new File(c.getCacheDir(), "update.apk");
            try {
                Net.file(BASE + "murart.apk", f, sha, new Net.Progress() { public void on(int p) { ui.on("load", name, p); } });
                PackageInfo p = c.getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
                if (p == null || !c.getPackageName().equals(p.packageName) || p.versionCode <= info(c).versionCode) throw new IOException("package");
                PackageInstaller pi = c.getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                sp.setAppPackageName(c.getPackageName());
                int id = pi.createSession(sp);
                PackageInstaller.Session s = pi.openSession(id);
                try {
                    OutputStream o = s.openWrite("murart", 0, f.length()); InputStream in = new FileInputStream(f); byte[] b = new byte[65536]; int n;
                    try { while ((n = in.read(b)) > 0) o.write(b, 0, n); s.fsync(o); } finally { in.close(); o.close(); }
                    // Система дописывает результат в этот Intent, поэтому он изменяемый (FLAG_MUTABLE с Android 12)
                    int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? 0x02000000 : 0);
                    s.commit(PendingIntent.getActivity(c, 3, new Intent(c, MainActivity.class).setAction(ACTION), fl).getIntentSender());
                } finally { s.close(); }
                ui.on("ask", name, 100);
            } catch (Exception e) { ui.on("bad", name, 0); }
            finally { f.delete(); busy = false; }
        } }).start();
    }
}
