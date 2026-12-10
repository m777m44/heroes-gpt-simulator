using System;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Networking;

public class SecureUpdateManager : MonoBehaviour
{
    public static SecureUpdateManager Instance { get; private set; }

    [Header("Configuration")]
    [SerializeField] private string versionJsonUrl = "https://cdn.example.com/game/version_android.json";
    [SerializeField] private int currentInternalVersion = 100; // يُقرأ من PlayerPrefs أو ملف محلي عند البدء

    public event Action<UpdateState, UpdateContext> OnUpdateStateChanged;
    public event Action OnUpdateCompleted;

    private VersionInfo _serverVersion;
    private string _tempDownloadPath;
    private string _tempExtractPath;
    private string _finalExtractPath;
    private UnityWebRequest _currentRequest;

    private void Awake()
    {
        if (Instance != null && Instance != this) { Destroy(gameObject); return; }
        Instance = this;
        DontDestroyOnLoad(gameObject);

        _tempDownloadPath = Path.Combine(Application.temporaryCachePath, "update_temp.zip");
        _tempExtractPath = Path.Combine(Application.temporaryCachePath, "update_staging");
        _finalExtractPath = Path.Combine(Application.persistentDataPath, "hotupdate");

        // قراءة الإصدار الداخلي المحفوظ
        currentInternalVersion = PlayerPrefs.GetInt("InternalVersion", currentInternalVersion);
    }

    public async Task CheckForUpdates()
    {
        InvokeState(UpdateState.Checking, new UpdateContext { message = "جاري فحص التحديثات...", progress = 0f });

        try
        {
            using (UnityWebRequest request = UnityWebRequest.Get(versionJsonUrl))
            {
                request.timeout = 10;
                var op = request.SendWebRequest();
                while (!op.isDone) await Task.Yield();

                if (request.result != UnityWebRequest.Result.Success)
                    throw new Exception($"فشل الاتصال: {request.error}");

                _serverVersion = JsonUtility.FromJson<VersionInfo>(request.downloadHandler.text);
            }

            EvaluateUpdate();
        }
        catch (Exception e)
        {
            InvokeState(UpdateState.Error, new UpdateContext { message = $"فشل الفحص: {e.Message}", progress = 0f, isForced = false, isExternal = false });
        }
    }

    private void EvaluateUpdate()
    {
        string currentExternal = Application.version; // من Project Settings
        var ctx = new UpdateContext();

        // 1. تحديث خارجي إجباري
        if (IsVersionLower(currentExternal, _serverVersion.minSupportedExternalVersion))
        {
            ctx.isForced = true; ctx.isExternal = true;
            ctx.message = $"تحديث خارجي إجباري مطلوب.\nالإصدار الحالي: {currentExternal}\nالأدنى المدعوم: {_serverVersion.minSupportedExternalVersion}\n\n{_serverVersion.releaseNotesAr}";
            InvokeState(UpdateState.UpdateAvailable, ctx);
            return;
        }

        // 2. تحديث داخلي
        if (currentInternalVersion < _serverVersion.latestInternalVersion)
        {
            ctx.isExternal = false;
            ctx.isForced = (currentInternalVersion < _serverVersion.minSupportedInternalVersion) || _serverVersion.forceInternalUpdate;
            float sizeMb = _serverVersion.internalPackageSizeBytes / (1024f * 1024f);
            ctx.message = $"تحديث داخلي متاح!\nالإصدار: {_serverVersion.latestInternalVersion}\nالحجم: {sizeMb:F1} ميجابايت\n\n{_serverVersion.releaseNotesAr}";
            InvokeState(UpdateState.UpdateAvailable, ctx);
            return;
        }

        // 3. تحديث خارجي اختياري
        if (IsVersionLower(currentExternal, _serverVersion.latestExternalVersion))
        {
            ctx.isForced = false; ctx.isExternal = true;
            ctx.message = $"نسخة جديدة متاحة على المتجر: {_serverVersion.latestExternalVersion}\n\n{_serverVersion.releaseNotesAr}";
            // نؤجل عرضه حتى بعد الدخول للعبة أو بعد الداخلي
            PlayerPrefs.SetString("PendingExternalUpdate", JsonUtility.ToJson(_serverVersion));
            PlayerPrefs.Save();
        }

        OnUpdateCompleted?.Invoke();
    }

    public async Task StartInternalUpdate()
    {
        if (_serverVersion == null || string.IsNullOrEmpty(_serverVersion.internalPackageUrl)) return;

        InvokeState(UpdateState.Downloading, new UpdateContext { message = "جاري تنزيل التحديث...", progress = 0f, isForced = false, isExternal = false });

        try
        {
            CleanupTemp();
            Directory.CreateDirectory(_tempExtractPath);

            using (_currentRequest = UnityWebRequest.Get(_serverVersion.internalPackageUrl))
            {
                var op = _currentRequest.SendWebRequest();
                while (!op.isDone)
                {
                    float p = _currentRequest.downloadProgress;
                    float dlMb = _currentRequest.downloadedBytes / (1024f * 1024f);
                    float totMb = _serverVersion.internalPackageSizeBytes / (1024f * 1024f);
                    InvokeState(UpdateState.Downloading, new UpdateContext { message = $"جاري التنزيل: {dlMb:F1} / {totMb:F1} MB", progress = p, isForced = false, isExternal = false });
                    await Task.Yield();
                }

                if (_currentRequest.result != UnityWebRequest.Result.Success)
                    throw new Exception($"فشل التنزيل: {_currentRequest.error}");

                File.WriteAllBytes(_tempDownloadPath, _currentRequest.downloadHandler.data);
            }

            await VerifyAndApplyUpdate();
        }
        catch (Exception e)
        {
            InvokeState(UpdateState.Error, new UpdateContext { message = $"فشل التحديث: {e.Message}", progress = 0f, isForced = false, isExternal = false });
            CleanupTemp();
        }
        finally { _currentRequest = null; }
    }

    public void CancelDownload()
    {
        if (_currentRequest != null) { _currentRequest.Abort(); _currentRequest = null; }
        CleanupTemp();
        // إرجاع الحالة للوحة "متاح" للسماح بإعادة المحاولة
        if (_serverVersion != null) EvaluateUpdate();
    }

    private async Task VerifyAndApplyUpdate()
    {
        InvokeState(UpdateState.Verifying, new UpdateContext { message = "جاري التحقق من سلامة الملفات...", progress = 0.5f, isForced = false, isExternal = false });

        // 1. SHA-256
        string fileHash = await CalculateSha256Async(_tempDownloadPath);
        if (!fileHash.Equals(_serverVersion.internalPackageSha256, StringComparison.OrdinalIgnoreCase))
            throw new Exception("فشل التحقق من سلامة الملف (Hash Mismatch). تم إلغاء التحديث لأمانك.");

        InvokeState(UpdateState.Applying, new UpdateContext { message = "جاري تطبيق التحديث...", progress = 0.8f, isForced = false, isExternal = false });

        // 2. فك ضغط آمن (Anti-ZipSlip)
        using (ZipArchive archive = ZipFile.OpenRead(_tempDownloadPath))
        {
            foreach (ZipArchiveEntry entry in archive.Entries)
            {
                if (string.IsNullOrEmpty(entry.Name)) continue; // مجلدات

                // حماية Zip Slip
                if (entry.FullName.Contains("..") || entry.FullName.StartsWith("/") || entry.FullName.StartsWith("\\"))
                    throw new Exception($"مسار ملف غير آمن تم رفضه: {entry.FullName}");

                string dest = Path.GetFullPath(Path.Combine(_tempExtractPath, entry.FullName));
                string allowedRoot = Path.GetFullPath(_tempExtractPath) + Path.DirectorySeparatorChar;
                if (!dest.StartsWith(allowedRoot))
                    throw new Exception($"محاولة خروج عن المجلد المسموح: {entry.FullName}");

                Directory.CreateDirectory(Path.GetDirectoryName(dest));
                entry.ExtractToFile(dest, true);
            }
        }

        // 3. التبديل الذرّي (Atomic Swap)
        if (Directory.Exists(_finalExtractPath))
        {
            string backup = _finalExtractPath + "_backup";
            if (Directory.Exists(backup)) Directory.Delete(backup, true);
            Directory.Move(_finalExtractPath, backup);
        }
        Directory.Move(_tempExtractPath, _finalExtractPath);

        // 4. حفظ الإصدار الجديد
        PlayerPrefs.SetInt("InternalVersion", _serverVersion.latestInternalVersion);
        PlayerPrefs.Save();

        CleanupTemp();
        InvokeState(UpdateState.Success, new UpdateContext { message = "تم التحديث بنجاح!", progress = 1f, isForced = false, isExternal = false });
    }

    private async Task<string> CalculateSha256Async(string path)
    {
        using (FileStream fs = File.OpenRead(path))
        using (SHA256 sha = SHA256.Create())
        {
            byte[] hash = await Task.Run(() => sha.ComputeHash(fs));
            var sb = new StringBuilder(hash.Length * 2);
            foreach (byte b in hash) sb.Append(b.ToString("x2"));
            return sb.ToString();
        }
    }

    private void CleanupTemp()
    {
        if (File.Exists(_tempDownloadPath)) File.Delete(_tempDownloadPath);
        if (Directory.Exists(_tempExtractPath)) Directory.Delete(_tempExtractPath, true);
    }

    private void InvokeState(UpdateState state, UpdateContext ctx)
    {
        OnUpdateStateChanged?.Invoke(state, ctx);
    }

    private bool IsVersionLower(string current, string minimum)
    {
        try { return new Version(current) < new Version(minimum); }
        catch { return string.Compare(current, minimum, StringComparison.Ordinal) < 0; }
    }

    public void TriggerExternalUpdate()
    {
        if (_serverVersion != null && !string.IsNullOrEmpty(_serverVersion.externalUpdateUrl))
            Application.OpenURL(_serverVersion.externalUpdateUrl);
#if UNITY_ANDROID
        else if (!string.IsNullOrEmpty(_serverVersion.directPackageUrl))
            PlatformUtils.InstallApk(_serverVersion.directPackageUrl); // للنسخ الجانبية فقط
#endif
    }

    // للاستخدام عند بدء اللعبة لعرض التحديث الخارجي المعلق
    public void CheckPendingExternalUpdate()
    {
        string json = PlayerPrefs.GetString("PendingExternalUpdate", "");
        if (!string.IsNullOrEmpty(json))
        {
            var ver = JsonUtility.FromJson<VersionInfo>(json);
            if (!IsVersionLower(Application.version, ver.latestExternalVersion)) // تم تحديث المتجر
            {
                PlayerPrefs.DeleteKey("PendingExternalUpdate");
                return;
            }
            var ctx = new UpdateContext { isForced = false, isExternal = true, message = $"نسخة جديدة على المتجر: {ver.latestExternalVersion}\n\n{ver.releaseNotesAr}" };
            InvokeState(UpdateState.UpdateAvailable, ctx);
        }
    }
}