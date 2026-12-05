package com.darkkiplay.ai;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.darkkiplay.agent.DarkAgentPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle b) {
        registerPlugin(DarkAgentPlugin.class);
        super.onCreate(b);
    }
}
