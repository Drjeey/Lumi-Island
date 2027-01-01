# R8 leaves out the parts of ZXing Lumi doesn't use. These are found by name, from the manifest or the page.
-dontobfuscate
# Without this the @JavascriptInterface labels go, and the page can't reach the app at all
-keepattributes RuntimeVisibleAnnotations
-keep class com.drjeey.lumi.MainActivity { *; }
-keep class com.drjeey.lumi.Scan { *; }
-keep class com.drjeey.lumi.FocusDone { *; }
-keep class com.drjeey.lumi.Island { *; }
-keep class com.drjeey.lumi.IslandSetup { *; }
-keep class com.drjeey.lumi.GoalsActivity { *; }
-keep class com.drjeey.lumi.Media { *; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-dontwarn **
# EnumMap looks these up by name; without them the app stops the moment it reads a code
-keepclassmembers enum * { public static **[] values(); public static ** valueOf(java.lang.String); }
