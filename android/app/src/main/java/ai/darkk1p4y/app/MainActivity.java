package ai.darkk1p4y.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import ai.darkk1p4y.app.plugins.DarkShellPlugin;
import ai.darkk1p4y.app.plugins.DarkControlPlugin;
import ai.darkk1p4y.app.plugins.DarkDevicePlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle b) {
        registerPlugin(DarkShellPlugin.class);
        registerPlugin(DarkControlPlugin.class);
        registerPlugin(DarkDevicePlugin.class);
        super.onCreate(b);
    }
}
