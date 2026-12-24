package nl.mikem.murart;

import android.app.*;
import android.content.*;
import android.os.Build;
import java.util.Calendar;

public class Remind extends BroadcastReceiver {
    static final String CH = "daily";
    static final int IMMUTABLE = 0x04000000;
    static final String[] TEXT = {
        "Пять минут с картиной. Сегодня ждёт новая история.",
        "Узнаете руку мастера по одной детали?",
        "Карты в колоде просят повторения.",
        "Веришь или нет? Проверьте себя.",
        "Маленькое путешествие по городам художников."};

    @Override public void onReceive(Context c, Intent i) {
        SharedPreferences p = c.getSharedPreferences("remind", 0);
        if (!p.getBoolean("on", false)) return;
        if ("tick".equals(i.getAction())) notify(c);
        set(c, true, p.getInt("h", 20), p.getInt("m", 0));
    }

    static void set(Context c, boolean on, int h, int m) {
        c.getSharedPreferences("remind", 0).edit().putBoolean("on", on).putInt("h", h).putInt("m", m).apply();
        AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, new Intent(c, Remind.class).setAction("tick"), PendingIntent.FLAG_UPDATE_CURRENT | IMMUTABLE);
        a.cancel(pi);
        if (!on) return;
        Calendar t = Calendar.getInstance();
        t.set(Calendar.HOUR_OF_DAY, h); t.set(Calendar.MINUTE, m); t.set(Calendar.SECOND, 0); t.set(Calendar.MILLISECOND, 0);
        if (t.getTimeInMillis() <= System.currentTimeMillis() + 1000) t.add(Calendar.DAY_OF_YEAR, 1);
        a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.getTimeInMillis(), pi);
    }

    static void channel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            Class<?> k = Class.forName("android.app.NotificationChannel");
            Object ch = k.getConstructor(String.class, CharSequence.class, int.class).newInstance(CH, "Ежедневное напоминание", 3);
            NotificationManager.class.getMethod("createNotificationChannel", k).invoke(c.getSystemService(Context.NOTIFICATION_SERVICE), ch);
        } catch (Exception e) { }
    }

    static void notify(Context c) {
        channel(c);
        Notification.Builder b = null;
        if (Build.VERSION.SDK_INT >= 26) try { b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, CH); } catch (Exception e) { }
        if (b == null) b = new Notification.Builder(c);
        String t = TEXT[(int) (System.currentTimeMillis() / 86400000L % TEXT.length)];
        b.setSmallIcon(R.drawable.note).setContentTitle("МурАрт").setContentText(t).setAutoCancel(true).setColor(0xFFE3C27A)
         .setContentIntent(PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | IMMUTABLE));
        try { ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(1, b.build()); } catch (Exception e) { }
    }
}
