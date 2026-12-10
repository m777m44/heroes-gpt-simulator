using UnityEngine;

public static class PlatformUtils
{
    public static void InstallApk(string filePath)
    {
#if UNITY_ANDROID && !UNITY_EDITOR
        try
        {
            using (var unityPlayer = new AndroidJavaClass("com.unity3d.player.UnityPlayer"))
            using (var activity = unityPlayer.GetStatic<AndroidJavaObject>("currentActivity"))
            using (var context = activity.Call<AndroidJavaObject>("getApplicationContext"))
            using (var fileProvider = new AndroidJavaClass("androidx.core.content.FileProvider"))
            using (var file = new AndroidJavaObject("java.io.File", filePath))
            {
                string authority = context.Call<string>("getPackageName") + ".fileprovider";
                using (var uri = fileProvider.CallStatic<AndroidJavaObject>("getUriForFile", context, authority, file))
                using (var intent = new AndroidJavaObject("android.content.Intent", "android.intent.action.VIEW"))
                {
                    intent.Call<AndroidJavaObject>("setDataAndType", uri, "application/vnd.android.package-archive");
                    intent.Call<AndroidJavaObject>("addFlags", 1); // FLAG_GRANT_READ_URI_PERMISSION
                    intent.Call<AndroidJavaObject>("addFlags", 0x10000000); // FLAG_ACTIVITY_NEW_TASK
                    activity.Call("startActivity", intent);
                }
            }
        }
        catch (Exception e) { Debug.LogError($"APK Install failed: {e.Message}"); }
#else
        Debug.Log("APK Install triggered (Editor/Non-Android mock).");
#endif
    }
}