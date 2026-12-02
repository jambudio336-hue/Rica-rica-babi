package ai.darkk1p4y.app.plugins;

import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.provider.Settings;
import android.util.Base64;
import android.view.accessibility.AccessibilityNodeInfo;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import ai.darkk1p4y.app.service.KiplayAccessibility;
import java.io.ByteArrayOutputStream;

@CapacitorPlugin(name = "DarkControl")
public class DarkControlPlugin extends Plugin {

    private boolean ready(PluginCall call) {
        if (KiplayAccessibility.I == null) { call.reject("Layanan aksesibilitas belum aktif"); return false; }
        return true;
    }

    @PluginMethod
    public void tap(PluginCall call) {
        if (!ready(call)) return;
        float x = call.getFloat("x", 0f), y = call.getFloat("y", 0f);
        KiplayAccessibility.I.tap(x, y, ok -> {
            JSObject o = new JSObject(); o.put("value", ok); call.resolve(o);
        });
    }

    @PluginMethod
    public void swipe(PluginCall call) {
        if (!ready(call)) return;
        float x1 = call.getFloat("x1", 0f), y1 = call.getFloat("y1", 0f);
        float x2 = call.getFloat("x2", 0f), y2 = call.getFloat("y2", 0f);
        long ms = call.getInt("ms", 260).longValue();
        KiplayAccessibility.I.swipe(x1, y1, x2, y2, ms, ok -> {
            JSObject o = new JSObject(); o.put("value", ok); call.resolve(o);
        });
    }

    @PluginMethod
    public void type(PluginCall call) {
        if (!ready(call)) return;
        String t = call.getString("text", "");
        JSObject o = new JSObject();
        o.put("value", KiplayAccessibility.I.type(t));
        call.resolve(o);
    }

    @PluginMethod
    public void global(PluginCall call) {
        if (!ready(call)) return;
        String a = call.getString("action", "back");
        boolean ok = false;
        switch (a) {
            case "back": ok = KiplayAccessibility.I.back(); break;
            case "home": ok = KiplayAccessibility.I.home(); break;
            case "recents": ok = KiplayAccessibility.I.recents(); break;
            case "notif": ok = KiplayAccessibility.I.notifs(); break;
        }
        JSObject o = new JSObject(); o.put("value", ok); call.resolve(o);
    }

    @PluginMethod
    public void screenshot(PluginCall call) {
        if (!ready(call)) return;
        KiplayAccessibility.I.shot(bmp -> {
            if (bmp == null) { call.reject("gagal ambil layar"); return; }
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.PNG, 90, bo);
            JSObject o = new JSObject();
            o.put("value", Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP));
            call.resolve(o);
        });
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject o = new JSObject();
        o.put("service", KiplayAccessibility.I != null);
        o.put("overlay", Settings.canDrawOverlays(getContext()));
        call.resolve(o);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        if (!Settings.canDrawOverlays(getContext())) {
            Intent o = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getContext().getPackageName()));
            o.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(o);
        }
        call.resolve();
    }
}
