package ai.darkk1p4y.app.service;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import androidx.annotation.Nullable;

public class DarkForeground extends Service {
    private static final String CH = "dk4_core";

    @Override
    public int onStartCommand(Intent i, int f, int s) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            NotificationChannel c = new NotificationChannel(CH, "DarkK1pL4Y Core", NotificationManager.IMPORTANCE_LOW);
            nm.createNotificationChannel(c);
            Notification n = new Notification.Builder(this, CH)
                .setContentTitle("DarkK1pL4Y aktif")
                .setContentText("Agen berjalan di latar belakang")
                .setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setOngoing(true)
                .build();
            startForeground(7, n);
        }
        return START_STICKY;
    }

    @Nullable @Override public IBinder onBind(Intent i) { return null; }
}
