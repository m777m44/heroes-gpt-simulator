using UnityEngine;
using UnityEngine.UI;
using TMPro;

public class UpdateUIController : MonoBehaviour
{
    [Header("UI References")]
    [SerializeField] private GameObject panelRoot;
    [SerializeField] private TextMeshProUGUI titleText;
    [SerializeField] private TextMeshProUGUI messageText;
    [SerializeField] private Slider progressBar;
    [SerializeField] private TextMeshProUGUI progressText;
    [SerializeField] private Button primaryBtn;
    [SerializeField] private TextMeshProUGUI primaryBtnText;
    [SerializeField] private Button secondaryBtn;
    [SerializeField] private TextMeshProUGUI secondaryBtnText;
    [SerializeField] private Image panelBackground; // للون الحالة (أحمر إجباري، أخضر نجاح، برتقالي تحميل)

    private UpdateContext _currentContext;

    private void Start()
    {
        if (SecureUpdateManager.Instance != null)
        {
            SecureUpdateManager.Instance.OnUpdateStateChanged += HandleState;
            SecureUpdateManager.Instance.OnUpdateCompleted += OnComplete;
        }
        primaryBtn.onClick.AddListener(OnPrimary);
        secondaryBtn.onClick.AddListener(OnSecondary);
        Hide();
    }

    private void HandleState(UpdateState state, UpdateContext ctx)
    {
        _currentContext = ctx;
        panelRoot.SetActive(true);
        bool showBar = state == UpdateState.Downloading || state == UpdateState.Verifying || state == UpdateState.Applying;
        progressBar.gameObject.SetActive(showBar);
        progressBar.value = ctx.progress;
        progressText.text = showBar ? $"{(ctx.progress * 100):F0}%" : "";
        messageText.text = ctx.message;

        // ألوان حالة اللوحة
        Color baseColor = new Color(0.06f, 0.06f, 0.12f, 0.95f);
        Color forcedColor = new Color(0.6f, 0.1f, 0.1f, 0.95f);
        Color successColor = new Color(0.1f, 0.4f, 0.1f, 0.95f);
        Color dlColor = new Color(0.1f, 0.2f, 0.5f, 0.95f);

        switch (state)
        {
            case UpdateState.Checking:
                titleText.text = "فحص التحديثات"; panelBackground.color = baseColor;
                SetBtns(false, false); break;
            case UpdateState.UpdateAvailable:
                titleText.text = ctx.isForced ? "⚠️ تحديث إجباري" : "📦 تحديث متاح";
                panelBackground.color = ctx.isForced ? forcedColor : baseColor;
                primaryBtnText.text = ctx.isExternal ? "🏪 الانتقال للمتجر" : "⬇️ تحديث الآن";
                secondaryBtnText.text = "⏭️ لاحقاً";
                SetBtns(true, !ctx.isForced); break;
            case UpdateState.Downloading:
                titleText.text = "⬇️ جاري التنزيل"; panelBackground.color = dlColor;
                secondaryBtnText.text = "❌ إلغاء";
                SetBtns(false, !ctx.isForced); break;
            case UpdateState.Verifying:
                titleText.text = "🔍 جاري التحقق"; panelBackground.color = dlColor;
                SetBtns(false, false); break;
            case UpdateState.Applying:
                titleText.text = "⚙️ جاري التطبيق"; panelBackground.color = dlColor;
                SetBtns(false, false); break;
            case UpdateState.Success:
                titleText.text = "✅ تم بنجاح!"; panelBackground.color = successColor;
                primaryBtnText.text = "🚀 دخول اللعبة";
                SetBtns(true, false); break;
            case UpdateState.Error:
                titleText.text = "❌ خطأ في التحديث"; panelBackground.color = forcedColor;
                primaryBtnText.text = "🔄 إعادة المحاولة";
                secondaryBtnText.text = "⏭️ لاحقاً";
                SetBtns(true, !ctx.isForced); break;
        }
        LayoutRebuilder.ForceRebuildLayoutImmediate(panelRoot.GetComponent<RectTransform>());
    }

    private void SetBtns(bool primary, bool secondary)
    {
        primaryBtn.gameObject.SetActive(primary);
        secondaryBtn.gameObject.SetActive(secondary && !_currentContext.isForced);
    }

    private void OnPrimary()
    {
        if (SecureUpdateManager.Instance == null) return;
        if (_currentContext.isExternal) { SecureUpdateManager.Instance.TriggerExternalUpdate(); if (_currentContext.isForced) Application.Quit(); }
        else { SecureUpdateManager.Instance.StartInternalUpdate(); }
    }

    private void OnSecondary()
    {
        if (_currentContext.isForced) return;
        // إذا كنا في حالة تنزيل -> إلغاء
        // غير ذلك -> تجاهل والدخول للعبة
        if (SecureUpdateManager.Instance != null)
        {
             // نحتاج لمعرفة الحالة الحالية، يمكن إضافة متغير للحالة في الـ Controller
             // للتبسيط: إذا كان زر الثانوي يظهر "إلغاء" نلغي، غير ذلك نتجاهل
             // يمكن التحقق من نص الزر أو تمرير الحالة في Event
        }
        Hide();
        SecureUpdateManager.Instance.OnUpdateCompleted?.Invoke();
    }

    private void OnComplete() { Hide(); }
    private void Hide() { panelRoot.SetActive(false); }
    private void OnDestroy() { if (SecureUpdateManager.Instance != null) { SecureUpdateManager.Instance.OnUpdateStateChanged -= HandleState; SecureUpdateManager.Instance.OnUpdateCompleted -= OnComplete; } }
}