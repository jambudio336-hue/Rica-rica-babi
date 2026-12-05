package com.darkkiplay.agent;

import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.os.Bundle;

import java.util.ArrayList;
import java.util.List;

public class DarkNotifListener extends NotificationListenerService {

    public static class Item {
        public String pkg, title, text;
        public long time;
    }

    private static final List<Item> CACHE = new ArrayList<>();

    @Override
    public void onNotificationPosted(StatusBarNotification s) {
        Bundle x = s.getNotification().extras;
        Item it = new Item();
        it.pkg = s.getPackageName();
        it.title = String.valueOf(x.getCharSequence("android.title"));
        it.text = String.valueOf(x.getCharSequence("android.text"));
        it.time = System.currentTimeMillis();
        synchronized (CACHE) {
            CACHE.add(it);
            while (CACHE.size() > 300) CACHE.remove(0);
        }
        DarkAgentPluginBridge.push("notif", it.pkg + "|" + it.title + "|" + it.text);
    }

    public static List<Item> snapshot(String pkg) {
        List<Item> out = new ArrayList<>();
        synchronized (CACHE) {
            for (Item i : CACHE) if (pkg == null || pkg.equals(i.pkg)) out.add(i);
        }
        return out;
    }

    public static void clear() { synchronized (CACHE) { CACHE.clear(); } }
}
