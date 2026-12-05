package com.darkkiplay.agent;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.os.Build;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

public class DarkAccessibilityService extends AccessibilityService {

    private static DarkAccessibilityService inst;

    public static boolean isAlive() { return inst != null; }

    @Override
    public void onServiceConnected() { inst = this; }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getEventType() == AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED && e.getText() != null) {
            StringBuilder sb = new StringBuilder();
            for (CharSequence c : e.getText()) sb.append(c);
            if (sb.length() > 0) DarkAgentPluginBridge.push("text", sb.toString());
        }
    }

    @Override public void onInterrupt() {}

    @Override public void onDestroy() { inst = null; super.onDestroy(); }

    public static boolean tap(float x, float y) {
        if (inst == null || Build.VERSION.SDK_INT < 24) return false;
        Path p = new Path();
        p.moveTo(x, y);
        GestureDescription g = new GestureDescription.Builder()
            .addStroke(new GestureDescription.StrokeDescription(p, 0, 60)).build();
        return inst.dispatchGesture(g, null, null);
    }

    public static boolean swipe(float x1, float y1, float x2, float y2) {
        if (inst == null || Build.VERSION.SDK_INT < 24) return false;
        Path p = new Path();
        p.moveTo(x1, y1);
        p.lineTo(x2, y2);
        GestureDescription g = new GestureDescription.Builder()
            .addStroke(new GestureDescription.StrokeDescription(p, 0, 220)).build();
        return inst.dispatchGesture(g, null, null);
    }

    public static void global(String a) {
        if (inst == null) return;
        int code;
        switch (a) {
            case "back": code = GLOBAL_ACTION_BACK; break;
            case "home": code = GLOBAL_ACTION_HOME; break;
            case "recents": code = GLOBAL_ACTION_RECENTS; break;
            case "notif": code = GLOBAL_ACTION_NOTIFICATIONS; break;
            case "lock": code = GLOBAL_ACTION_LOCK_SCREEN; break;
            case "power": code = GLOBAL_ACTION_POWER_DIALOG; break;
            default: return;
        }
        inst.performGlobalAction(code);
    }

    public static String screenText() {
        if (inst == null) return "";
        AccessibilityNodeInfo root = inst.getRootInActiveWindow();
        if (root == null) return "";
        StringBuilder sb = new StringBuilder();
        walk(root, sb, 0);
        return sb.toString();
    }

    private static void walk(AccessibilityNodeInfo n, StringBuilder sb, int d) {
        if (n == null || d > 25) return;
        CharSequence t = n.getText();
        if (t == null) t = n.getContentDescription();
        if (t != null && t.length() > 0) sb.append(t).append('\n');
        for (int i = 0; i < n.getChildCount(); i++) walk(n.getChild(i), sb, d + 1);
    }
}
