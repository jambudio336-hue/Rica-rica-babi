# Capacitor inti
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod public <methods>;
    @com.getcapacitor.annotation.Permission <fields>;
    @com.getcapacitor.PermissionCallback <methods>;
    @com.getcapacitor.ActivityCallback <methods>;
}
-keepclassmembers class * { @com.getcapacitor.JSInject <methods>; }

# Plugin kita
-keep class com.darkkiplay.agent.** { *; }
-keepclassmembers class com.darkkiplay.agent.** { public *; }
-keepnames class com.darkkiplay.agent.** { *; }

# Service / receiver / admin (dipanggil sistem by name)
-keep class * extends android.app.Service
-keep class * extends android.content.BroadcastReceiver
-keep class * extends android.app.admin.DeviceAdminReceiver
-keep class * extends android.accessibilityservice.AccessibilityService
-keep class * extends android.service.notification.NotificationListenerService

# Cordova / WebView bridge
-keep class org.apache.cordova.** { *; }
-keep public class * extends android.webkit.WebViewClient
-dontwarn org.apache.cordova.**

# JSON & refleksi
-keepattributes Signature,InnerClasses,EnclosingMethod,*Annotation*
-keepclassmembers,allowobfuscation class * { @com.google.gson.annotations.SerializedName <fields>; }
-keep class com.google.gson.** { *; }
-dontwarn com.google.gson.**

# Jangan acak nama kelas yang dipanggil via Class.forName
-keepnames class * implements java.io.Serializable
