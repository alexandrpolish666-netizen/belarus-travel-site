# Preserve JS bridge and annotation metadata under R8 minification
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class by.belarus.guide.MainActivity$AndroidBridge { *; }

