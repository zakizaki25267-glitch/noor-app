package com.noor.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;

/** Started by an Android alarm: plays the adhan on the alarm volume, app open or closed. */
public class AdhanService extends Service {
    private static final int TEST = 999;
    private MediaPlayer player;

    private static PendingIntent alarm(Context c, int id) {
        Intent i = new Intent(c, AdhanService.class);
        int flags = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        return Build.VERSION.SDK_INT >= 26
            ? PendingIntent.getForegroundService(c, id, i, flags)
            : PendingIntent.getService(c, id, i, flags);
    }

    private static void set(Context c, int id, long at) {
        AlarmManager am = (AlarmManager) c.getSystemService(ALARM_SERVICE);
        PendingIntent show = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), alarm(c, id));
    }

    /** times: comma separated epoch milliseconds. Replaces the previous list. */
    public static void schedule(Context c, String times) {
        AlarmManager am = (AlarmManager) c.getSystemService(ALARM_SERVICE);
        for (int i = 0; i < 40; i++) am.cancel(alarm(c, i));
        int id = 0;
        for (String t : times.split(",")) {
            if (t.isEmpty() || id >= 40) continue;
            long at = Long.parseLong(t);
            if (at > System.currentTimeMillis()) set(c, id++, at);
        }
    }

    public static void test(Context c) {
        set(c, TEST, System.currentTimeMillis() + 60000);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "stop".equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel("adhan-alarm", "منبّه الأذان", NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(null, null);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(ch);
        }
        PendingIntent stop = PendingIntent.getService(this, 1000,
            new Intent(this, AdhanService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new NotificationCompat.Builder(this, "adhan-alarm")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("حان وقت الأذان")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .addAction(android.R.drawable.ic_media_pause, "إيقاف", stop)
            .setOngoing(true)
            .build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(2, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(2, n);
        play();
        return START_NOT_STICKY;
    }

    private void play() {
        release();
        try {
            int res = getResources().getIdentifier("adhan", "raw", getPackageName());
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build());
            player.setDataSource(this, Uri.parse("android.resource://" + getPackageName() + "/" + res));
            player.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            player.setOnCompletionListener(p -> stopSelf());
            player.prepare();
            player.start();
        } catch (Exception e) {
            android.util.Log.e("noor", "adhan", e);
            stopSelf();
        }
    }

    private void release() {
        if (player != null) player.release();
        player = null;
    }

    @Override
    public void onDestroy() {
        release();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
