package ai.darkk1p4y.app.plugins;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import ai.darkk1p4y.app.service.DarkForeground;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.util.List;
import java.util.concurrent.TimeUnit;

@CapacitorPlugin(name = "DarkShell")
public class DarkShellPlugin extends Plugin {

    private String run(String cmd, boolean root) throws Exception {
        ProcessBuilder pb = root ? new ProcessBuilder("su", "-c", cmd) : new ProcessBuilder("sh", "-c", cmd);
        pb.redirectErrorStream(true);
        Process p = pb.start();
        StringBuilder sb = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream()))) {
            String l;
            while ((l = r.readLine()) != null) { sb.append(l).append('\n'); if (sb.length() > 400_000) break; }
        }
        p.waitFor(20, TimeUnit.SECONDS);
        return sb.toString();
    }

    @PluginMethod
    public void sh(PluginCall call) {
        String cmd = call.getString("cmd", "id");
        boolean root = call.getBoolean("root", false);
        new Thread(() -> {
            JSObject out = new JSObject();
            try {
                String res = run(cmd, root);
                out.put("code", 0);
                out.put("out", res);
                out.put("err", "");
            } catch (Exception e) {
                out.put("code", -1);
                out.put("out", "");
                out.put("err", String.valueOf(e.getMessage()));
            }
            call.resolve(out);
        }).start();
    }

    @PluginMethod
    public void isRoot(PluginCall call) {
        new Thread(() -> {
            boolean ok;
            try { ok = run("id", true).contains("uid=0"); } catch (Exception e) { ok = false; }
            JSObject o = new JSObject(); o.put("value", ok); call.resolve(o);
        }).start();
    }

    @PluginMethod
    public void apps(PluginCall call) {
        new Thread(() -> {
            JSArray arr = new JSArray();
            PackageManager pm = getContext().getPackageManager();
            Intent i = new Intent(Intent.ACTION_MAIN, null);
            i.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> list = pm.queryIntentActivities(i, 0);
            for (ResolveInfo ri : list) {
                JSObject o = new JSObject();
                o.put("label", String.valueOf(ri.loadLabel(pm)));
                o.put("pkg", ri.activityInfo.packageName);
                arr.put(o);
            }
            JSObject out = new JSObject(); out.put("value", arr); call.resolve(out);
        }).start();
    }

    @PluginMethod
    public void launch(PluginCall call) {
        String pkg = call.getString("pkg", "");
        Intent i = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        if (i == null) {
            i = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + pkg));
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url", "");
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        String name = call.getString("name", "file.bin");
        String b64 = call.getString("data", "");
        try {
            File dir = new File(getContext().getExternalFilesDir(null), "out");
            dir.mkdirs();
            File f = new File(dir, name);
            try (FileOutputStream fo = new FileOutputStream(f)) {
                fo.write(Base64.decode(b64, Base64.DEFAULT));
            }
            JSObject o = new JSObject(); o.put("path", f.getAbsolutePath()); call.resolve(o);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void service(PluginCall call) {
        boolean on = call.getBoolean("on", true);
        Intent i = new Intent(getContext(), DarkForeground.class);
        if (on) {
            if (Build.VERSION.SDK_INT >= 26) getContext().startForegroundService(i);
            else getContext().startService(i);
        } else getContext().stopService(i);
        JSObject o = new JSObject(); o.put("value", on); call.resolve(o);
    }
}
