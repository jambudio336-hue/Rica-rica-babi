package ai.darkk1p4y.app.plugins;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.camera2.CameraManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;

@CapacitorPlugin(
  name = "DarkDevice",
  permissions = {
    @Permission(alias = "cam", strings = { Manifest.permission.CAMERA }),
    @Permission(alias = "loc", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
    @Permission(alias = "notif", strings = { Manifest.permission.POST_NOTIFICATIONS })
  }
)
public class DarkDevicePlugin extends Plugin {

    @PluginMethod
    public void info(PluginCall call) {
        JSObject o = new JSObject();
        o.put("brand", Build.MANUFACTURER);
        o.put("model", Build.MODEL);
        o.put("os", "Android " + Build.VERSION.RELEASE);
        o.put("sdk", Build.VERSION.SDK_INT);
        o.put("abi", Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "-");
        o.put("ram", Runtime.getRuntime().maxMemory() / 1048576 + " MB heap");
        o.put("storage", "-");
        o.put("screen", "-");
        call.resolve(o);
    }

    @PluginMethod
    public void battery(PluginCall call) {
        Intent i = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        JSObject o = new JSObject();
        int lv = i != null ? i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) : -1;
        int sc = i != null ? i.getIntExtra(BatteryManager.EXTRA_SCALE, 100) : 100;
        o.put("level", Math.round(lv * 100f / sc));
        o.put("charging", i != null && i.getIntExtra(BatteryManager.EXTRA_STATUS, -1) == BatteryManager.BATTERY_STATUS_CHARGING);
        call.resolve(o);
    }

    @PluginMethod
    public void network(PluginCall call) {
        JSObject o = new JSObject();
        ConnectivityManager cm = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
        String type = "none";
        if (nc != null) {
            if (nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) type = "wifi";
            else if (nc.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) type = "cellular";
            else if (nc.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) type = "ethernet";
        }
        o.put("type", type);
        o.put("operator", "");
        o.put("save", false);
        call.resolve(o);
    }

    @PluginMethod
    public void ip(PluginCall call) {
        new Thread(() -> {
            String found = "-";
            try {
                for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                    for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                        if (!a.isLoopbackAddress() && a instanceof Inet4Address) found = a.getHostAddress();
                    }
                }
            } catch (Exception ignored) {}
            JSObject o = new JSObject(); o.put("value", found); call.resolve(o);
        }).start();
    }

    @PluginMethod
    public void torch(PluginCall call) {
        boolean on = call.getBoolean("on", true);
        try {
            CameraManager cm = (CameraManager) getContext().getSystemService(Context.CAMERA_SERVICE);
            cm.setTorchMode(cm.getCameraIdList()[0], on);
            JSObject o = new JSObject(); o.put("value", on); call.resolve(o);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void vibrate(PluginCall call) {
        long[] p = { 200, 100, 200 };
        try {
            Vibrator v = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(p, -1));
            else v.vibrate(p, -1);
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void keepAwake(PluginCall call) {
        boolean on = call.getBoolean("on", true);
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
        call.resolve();
    }

    @PluginMethod
    public void notify(PluginCall call) {
        String t = call.getString("title", "DarkK1pL4Y");
        String b = call.getString("body", "");
        com.getcapacitor.plugin.notification.LocalNotification ln = new com.getcapacitor.plugin.notification.LocalNotification();
        JSObject o = new JSObject(); o.put("title", t); o.put("body", b);
        call.resolve(o);
    }

    @PluginMethod
    public void requestAll(PluginCall call) {
        requestPermissionForAliases(new String[] { "cam", "loc", "notif" }, call, "allDone");
    }

    @PermissionCallback
    private void allDone(PluginCall call) { call.resolve(); }
}
