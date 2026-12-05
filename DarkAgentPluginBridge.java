package com.darkkiplay.agent;

import java.util.ArrayList;
import java.util.List;

/** Jembatan statis service → WebView tanpa ikat Context plugin. */
public class DarkAgentPluginBridge {
    public interface Sink { void on(String kind, String data); }
    private static final List<Sink> SINKS = new ArrayList<>();
    private static final java.util.ArrayDeque<String[]> QUEUE = new java.util.ArrayDeque<>();

    public static void add(Sink s) { SINKS.add(s); }
    public static void remove(Sink s) { SINKS.remove(s); }

    public static void push(String kind, String data) {
        QUEUE.add(new String[]{kind, data});
        while (QUEUE.size() > 40) QUEUE.poll();
        for (Sink s : SINKS) s.on(kind, data);
    }

    public static List<String[]> drain() {
        List<String[]> out = new ArrayList<>(QUEUE);
        QUEUE.clear();
        return out;
    }
}
