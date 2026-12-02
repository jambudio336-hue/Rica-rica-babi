package ai.darkk1p4y.app.service;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Bitmap;
import android.graphics.Path;
import android.os.Build;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.List;
import java.util.function.Consumer;

public class KiplayAccessibility extends AccessibilityService {

    public interface Cb { void done(boolean ok); }
    public interface Shot { void done(Bitmap bmp); }

    public static KiplayAccessibility I;

    @Override public void onServiceConnected() { I = this; }
    @Override public void onAccessibilityEvent(AccessibilityEvent e) {}
    @Override public void onInterrupt() {}
    @Override public void onDestroy() { if (I == this) I = null; super.onDestroy(); }

    public void tap(float x, float y, Cb cb) {
        Path p = new Path();
        p.moveTo(x, y);
        GestureDescription.StrokeDescription s = new GestureDescription.StrokeDescription(p, 0, 60);
        cb.done(dispatch(new GestureDescription.Builder().addStroke(s).build()));
    }

    public void swipe(float x1, float y1, float x2, float y2, long ms, Cb cb) {
        Path p = new Path();
        p.moveTo(x1, y1);
        p.lineTo(x2, y2);
        GestureDescription.StrokeDescription s = new GestureDescription.StrokeDescription(p, 0, ms);
        cb.done(dispatch(new GestureDescription.Builder().addStroke(s).build()));
    }

    private boolean dispatch(GestureDescription g) {
        return dispatchGesture(g, new GestureResultCallback() {
            @Override public void onCompleted(GestureDescription d) {}
            @Override public void onCancelled(GestureDescription d) {}
        }, null);
    }

    public boolean type(String text) {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;
        AccessibilityNodeInfo focus = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        if (focus == null) return false;
        android.os.Bundle b = new android.os.Bundle();
        b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text);
        return focus.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, b);
    }

    public boolean back() { return performGlobalAction(GLOBAL_ACTION_BACK); }
    public boolean home() { return performGlobalAction(GLOBAL_ACTION_HOME); }
    public boolean recents() { return performGlobalAction(GLOBAL_ACTION_RECENTS); }
    public boolean notifs() { return performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS); }

    public void shot(Shot cb) {
        if (Build.VERSION.SDK_INT < 30) { cb.done(null); return; }
        takeScreenshot(android.view.Display.DEFAULT_DISPLAY, getMainExecutor(), new TakeScreenshotCallback() {
            @Override public void onSuccess(ScreenshotResult r) {
                cb.done(Bitmap.wrapHardwareBuffer(r.getHardwareBuffer(), r.getColorSpace()));
            }
            @Override public void onFailure(int err) { cb.done(null); }
        });
    }
}
