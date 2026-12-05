package com.darkkiplay.agent;

import android.app.admin.DeviceAdminReceiver;
import android.content.Context;
import android.content.Intent;

public class DarkAdminReceiver extends DeviceAdminReceiver {

    @Override
    public CharSequence onDisableRequested(Context c, Intent i) {
        return "Kalau dimatikan, perangkat nggak bisa dikunci atau di-reset dari jarak jauh.";
    }

    @Override
    public void onDisabled(Context c, Intent i) { super.onDisabled(c, i); }

    @Override
    public void onEnabled(Context c, Intent i) { super.onEnabled(c, i); }
}
