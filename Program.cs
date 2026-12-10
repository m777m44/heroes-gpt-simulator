// في أول Scene (Bootstrap Scene)
public class GameBootstrap : MonoBehaviour
{
    async void Start()
    {
        // 1. تهيئة المدير
        var mgr = SecureUpdateManager.Instance;

        // 2. فحص التحديثات (غير حاصر للواجهة، اللوحة تظهر تلقائيًا عبر Event)
        await mgr.CheckForUpdates();

        // 3. انتظار قرار اللاعب (تعتمد على Event OnUpdateCompleted أو حالة Success)
        // يتم ذلك عبر Coroutine أو async/await مع CancellationToken مرتبط بزر "دخول اللعبة"
        await WaitForUpdateDecision();

        // 4. تحميل موارد Hot Update (إن وجدت)
        LoadHotUpdateResources();

        // 5. فحص التحديث الخارجي المعلق (اختياري)
        mgr.CheckPendingExternalUpdate();

        // 6. الانتقال للمشهد الرئيسي
        SceneManager.LoadScene("MainMenu");
    }

    async Task WaitForUpdateDecision()
    {
        var tcs = new TaskCompletionSource<bool>();
        Action onDone = () => tcs.TrySetResult(true);
        SecureUpdateManager.Instance.OnUpdateCompleted += onDone;
        // أيضاً عند نجاح التحديث الداخلي
        SecureUpdateManager.Instance.OnUpdateStateChanged += (s, c) => { if (s == UpdateState.Success) onDone(); };
        
        // مهلة أمان قصوى (مثلاً 30 ثانية) لمنع التعليق الدائم
        var delay = Task.Delay(30000);
        var completed = await Task.WhenAny(tcs.Task, delay);
        if (completed == delay) Debug.LogWarning("Update decision timeout, proceeding...");
        
        SecureUpdateManager.Instance.OnUpdateCompleted -= onDone;
    }

    void LoadHotUpdateResources()
    {
        string hotPath = Path.Combine(Application.persistentDataPath, "hotupdate");
        if (Directory.Exists(hotPath))
        {
            // مثال: تحميل AssetBundles من المسار الجديد
            // AssetBundle.LoadFromFileAsync(Path.Combine(hotPath, "assets.bundle"));
            Debug.Log($"Hot update resources loaded from: {hotPath}");
        }
    }
}