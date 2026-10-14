# ====================================================================
# ShNews - ProGuard / R8 Optimization & Compression Rules for F-Droid
# ====================================================================

# Enable maximum R8 code optimization passes
-optimizationpasses 5
-allowaccessmodification
-repackageclasses 'org.shnews.reader.internal'

# Preserve line numbers for meaningful stacktraces in bug reports
-renamesourcefileattribute SourceFile
-keepattributes SourceFile,LineNumberTable,*Annotation*

# Strip development logging in release builds to shrink APK size
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
    public static int i(...);
}

# AndroidX Core & AppCompat
-keep class androidx.appcompat.** { *; }
-keep interface androidx.appcompat.** { *; }
-dontwarn androidx.appcompat.**

# AndroidX Webkit Asset Loader (required for offline asset delivery)
-keep class androidx.webkit.** { *; }
-keep interface androidx.webkit.** { *; }
-dontwarn androidx.webkit.**

# Preserve WebView and JavaScript interfaces
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

-keepclassmembers class * extends android.webkit.WebViewClient {
    <methods>;
}

-keepclassmembers class * extends android.webkit.WebChromeClient {
    <methods>;
}

# Keep the Application and Activity classes
-keep public class org.shnews.reader.MainActivity {
    public *;
}

# Keep view constructors for XML layout inflation
-keepclasseswithmembers class * {
    public <init>(android.content.Context, android.util.AttributeSet);
}
-keepclasseswithmembers class * {
    public <init>(android.content.Context, android.util.AttributeSet, int);
}

# Preserve Parcelable and Serializable implementations
-keepclassmembers class * implements android.os.Parcelable {
    static ** CREATOR;
}

# Keep Kotlin intrinsics and metadata clean
-dontwarn kotlin.**
-dontwarn org.jetbrains.annotations.**
