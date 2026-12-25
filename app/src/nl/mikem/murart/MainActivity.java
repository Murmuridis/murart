package nl.mikem.murart;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.os.*;
import android.view.*;
import android.webkit.*;
import org.json.JSONObject;

public class MainActivity extends Activity {
    WebView w;
    boolean tv;
    final Sync sync = new Sync();
    Update upd;
    Duel duel;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        UiModeManager u = (UiModeManager) getSystemService(Context.UI_MODE_SERVICE);
        tv = u.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION || getPackageManager().hasSystemFeature("android.software.leanback");
        upd = new Update(getApplicationContext(), new Update.Ui() { public void on(String s, String n, int p) { updated(s, n, p); } });
        final android.content.res.AssetManager am = getApplicationContext().getAssets();
        duel = new Duel(new Duel.Files() { public java.io.InputStream open(String p) throws java.io.IOException { return am.open(p); } },
            new Duel.Ui() { public void on(final String id, final String j) { runOnUiThread(new Runnable() { public void run() {
                if (!isDestroyed()) w.evaluateJavascript("onDuel(" + JSONObject.quote(id) + "," + JSONObject.quote(j) + ")", null); } }); } });
        w = new WebView(this);
        w.setBackgroundColor(0xFF0D0B09);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.setVerticalScrollBarEnabled(false); w.setHorizontalScrollBarEnabled(false);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setTextZoom(100);
        s.setAllowFileAccess(true); s.setBlockNetworkLoads(true);
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
        });
        w.addJavascriptInterface(new Bridge(), "MurArt");
        w.setFocusable(true); w.setFocusableInTouchMode(true);
        setContentView(w);
        if (tv) w.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        w.requestFocus();
        w.loadUrl("file:///android_asset/index.html");
    }

    @Override public void onBackPressed() {
        w.evaluateJavascript("window.appBack?appBack():false", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); }
        });
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        // Кнопка OK на пульте приходит как DPAD_CENTER, странице нужен Enter
        if (e.getKeyCode() == KeyEvent.KEYCODE_DPAD_CENTER)
            return super.dispatchKeyEvent(new KeyEvent(e.getDownTime(), e.getEventTime(), e.getAction(), KeyEvent.KEYCODE_ENTER, e.getRepeatCount(), e.getMetaState()));
        return super.dispatchKeyEvent(e);
    }
    @Override protected void onResume() { super.onResume(); w.onResume(); w.requestFocus(); }
    @Override protected void onPause() { w.onPause(); super.onPause(); }
    @Override protected void onDestroy() { sync.stop(); duel.close(); w.destroy(); super.onDestroy(); }

    void updated(final String state, final String name, final int percent) {
        runOnUiThread(new Runnable() { public void run() {
            if (!isDestroyed()) w.evaluateJavascript("onUpd(" + JSONObject.quote(state) + "," + JSONObject.quote(name) + "," + percent + ")", null);
        } });
    }
    /** Ответ установщика: показать системное окно подтверждения или сообщить об отказе. */
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (!Update.ACTION.equals(i.getAction())) return;
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent q = i.getParcelableExtra(Intent.EXTRA_INTENT);
            try { startActivity(q); } catch (Exception e) { updated("bad", "", 0); }
        } else if (st == PackageInstaller.STATUS_FAILURE_ABORTED) updated("stop", "", 0);
        else if (st != PackageInstaller.STATUS_SUCCESS) updated("bad", "", 0);
    }

    void result(final boolean ok, final String text) {
        runOnUiThread(new Runnable() { public void run() {
            w.evaluateJavascript("onSync(" + ok + "," + JSONObject.quote(text) + ")", null);
        } });
    }

    class Bridge {
        @JavascriptInterface public boolean isTv() { return tv; }
        @JavascriptInterface public void awake(final boolean on) {
            runOnUiThread(new Runnable() { public void run() {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } });
        }
        @JavascriptInterface public void remind(final boolean on, final int h, final int m) {
            runOnUiThread(new Runnable() { public void run() {
                Remind.channel(MainActivity.this);
                if (on && Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
                Remind.set(MainActivity.this, on, h, m);
            } });
        }
        // открываем только поиск картинок, ничего другого
        @JavascriptInterface public void openUrl(final String u) {
            if (u == null || !u.startsWith("https://www.google.com/search?")) return;
            runOnUiThread(new Runnable() { public void run() {
                try { startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(u))); }
                catch (Exception e) { android.widget.Toast.makeText(MainActivity.this, "Не найден браузер", android.widget.Toast.LENGTH_LONG).show(); }
            } });
        }
        @JavascriptInterface public String version() { return Update.info(MainActivity.this).versionName; }
        @JavascriptInterface public void updCheck() { upd.check(); }
        @JavascriptInterface public void updInstall() { upd.install(); }
        @JavascriptInterface public String syncHost(String json) {
            return sync.host(json, new Sync.Done() { public void on(boolean ok, String t) { result(ok, t); } });
        }
        @JavascriptInterface public String duelOpen() { return duel.open(); }
        @JavascriptInterface public void duelPush(String id, String json) { duel.push(id, json); }
        @JavascriptInterface public void duelDrop(String id) { duel.drop(id); }
        @JavascriptInterface public void duelClose() { duel.close(); }
        @JavascriptInterface public void syncStop() { sync.stop(); }
        @JavascriptInterface public void syncJoin(String code, String json) {
            Sync.join(code, json, new Sync.Done() { public void on(boolean ok, String t) { result(ok, t); } });
        }
    }
}
