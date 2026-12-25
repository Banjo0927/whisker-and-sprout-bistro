using TMPro;
using UnityEngine;
using UnityEngine.UI;
using WhiskerSprout.Core;
using WhiskerSprout.Data;

namespace WhiskerSprout.UI
{
    /// <summary>
    /// Main uGUI + TextMeshPro HUD controller for Whisker &amp; Sprout Bistro.
    /// Owns the BistroGameEngine simulation, SaveService lifecycle, and binds
    /// Top HUD, Cozy Flow badge, XP bar, and "While You Were Away" modal.
    /// </summary>
    public sealed class BistroHudController : MonoBehaviour
    {
        [Header("Top Currency HUD")]
        [SerializeField] private TMP_Text coinsLabel;
        [SerializeField] private TMP_Text gemsLabel;
        [SerializeField] private TMP_Text acornsLabel;
        [SerializeField] private GameObject acornsPillRoot;
        [SerializeField] private TMP_Text levelLabel;

        [Header("XP, Boost & Cozy Flow")]
        [SerializeField] private Slider xpSlider;
        [SerializeField] private TMP_Text xpLabel;
        [SerializeField] private TMP_Text boostBadgeLabel;
        [SerializeField] private GameObject cozyFlowRoot;
        [SerializeField] private TMP_Text cozyFlowLabel;

        [Header("While You Were Away Modal")]
        [SerializeField] private GameObject welcomeBackModal;
        [SerializeField] private TMP_Text welcomeBackSummaryText;

        public BistroGameEngine Engine { get; private set; }
        private SaveService _saveService;
        private float _autosaveTimer;

        private async void Awake()
        {
            Engine = new BistroGameEngine();
            _saveService = new SaveService();

            Engine.OnStateChanged += RefreshHud;
            Engine.OnOfflineProgressReady += ShowWelcomeBackModal;

            BistroSaveData saved = await _saveService.LoadBestAsync();
            if (saved != null)
            {
                Engine.Hydrate(saved);
            }

            RefreshHud();
        }

        private void OnDestroy()
        {
            if (Engine != null)
            {
                Engine.OnStateChanged -= RefreshHud;
                Engine.OnOfflineProgressReady -= ShowWelcomeBackModal;
            }
        }

        private void Update()
        {
            if (Engine == null) return;
            Engine.Tick(Time.deltaTime);

            _autosaveTimer += Time.deltaTime;
            if (_autosaveTimer >= 5f)
            {
                _autosaveTimer = 0f;
                _ = _saveService.SaveAsync(Engine.Serialize());
            }

            RefreshHud();
        }

        private void OnApplicationPause(bool paused)
        {
            if (paused && Engine != null && _saveService != null)
            {
                _ = _saveService.SaveAsync(Engine.Serialize());
            }
        }

        private void OnApplicationQuit()
        {
            if (Engine != null && _saveService != null)
            {
                _ = _saveService.SaveAsync(Engine.Serialize());
            }
        }

        public void OnCollectWelcomeBackClicked()
        {
            Engine.CollectWelcomeBack();
            if (welcomeBackModal != null) welcomeBackModal.SetActive(false);
            _ = _saveService.SaveAsync(Engine.Serialize());
        }

        public void OnHappyHourClicked()
        {
            Engine.ActivateHappyHour();
        }

        public void OnTipJarClicked()
        {
            Engine.CollectTipJar();
        }

        public void OnStationTapped(string stationId)
        {
            Engine.TapCookingStation(stationId);
        }

        public void OnDeliveryPhoneClicked()
        {
            Engine.SpawnDeliveryRider();
        }

        private void ShowWelcomeBackModal(OfflineSummary summary)
        {
            if (welcomeBackModal == null || summary == null) return;
            if (welcomeBackSummaryText != null)
            {
                welcomeBackSummaryText.text =
                    $"Bistro Earnings: +{GameCatalog.FormatNumber(summary.coinsEarned)}\n" +
                    $"Tip Jar: +{GameCatalog.FormatNumber(summary.tipJarAdded)}\n" +
                    $"Crops Ripened: {summary.cropsRipened} | Buddy Harvests: +{summary.cropsHarvestedOffline}";
            }
            welcomeBackModal.SetActive(true);
        }

        private void RefreshHud()
        {
            if (Engine == null) return;

            if (coinsLabel != null) coinsLabel.text = GameCatalog.FormatNumber(Engine.Coins);
            if (gemsLabel != null) gemsLabel.text = GameCatalog.FormatNumber(Engine.Gems);
            if (levelLabel != null) levelLabel.text = $"Lv.{Engine.Level}";

            bool showAcorns = Engine.Acorns > 0 || Engine.PrestigeCount > 0;
            if (acornsPillRoot != null) acornsPillRoot.SetActive(showAcorns);
            if (acornsLabel != null && showAcorns) acornsLabel.text = GameCatalog.FormatNumber(Engine.Acorns);

            int neededXp = GameCatalog.XpForLevel(Engine.Level);
            if (xpSlider != null) xpSlider.value = neededXp > 0 ? (float)Engine.Xp / neededXp : 0f;
            if (xpLabel != null) xpLabel.text = $"Lv.{Engine.Level}  •  {Engine.Xp} / {neededXp} XP";
            if (boostBadgeLabel != null) boostBadgeLabel.text = $"+{Engine.GetActiveBoostPercent()}%";

            bool flowActive = Engine.ComboCount >= 2;
            if (cozyFlowRoot != null) cozyFlowRoot.SetActive(flowActive);
            if (cozyFlowLabel != null && flowActive)
            {
                cozyFlowLabel.text = $"x{Engine.GetComboMultiplier():0.00} Flow";
            }
        }
    }
}
