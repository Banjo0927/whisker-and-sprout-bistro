using System;
using System.Collections.Generic;
using WhiskerSprout.Data;

namespace WhiskerSprout.Core
{
    [Serializable]
    public sealed class PlotState
    {
        public int id;
        public int bedIdx;
        public int slotIdx;
        public string cropId;
        public float progress;
        public bool watered;
        public bool golden;
    }

    [Serializable]
    public sealed class StationState
    {
        public string id;
        public bool unlocked;
        public int level = 1;
        public int activeCustomerId;
        public float cookProgress;
        public float cookDuration = 3.4f;
        public int sizzleTaps;
        public bool isGolden;
        public bool isFarmFresh;
    }

    [Serializable]
    public sealed class OfflineSummary
    {
        public int elapsedSec;
        public int coinsEarned;
        public int tipJarAdded;
        public int cropsRipened;
        public int cropsHarvestedOffline;
    }

    [Serializable]
    public sealed class StringIntPair
    {
        public string key;
        public int value;
    }

    [Serializable]
    public sealed class BistroSaveData
    {
        public int v = 3;
        public long savedAtUnixMs;
        public int ambiance;
        public double coins;
        public int gems;
        public int acorns;
        public int level = 1;
        public int xp;
        public int totalDishesServed;
        public int totalCropsHarvested;
        public int goldenDishesCooked;
        public float boostCharge;
        public int tipJarLevel = 1;
        public float tipJarCoins;
        public int bedsUnlocked = 2;
        public int tablesUnlocked = 2;
        public bool terraceUnlocked;
        public int waiterLevel = 1;
        public int pipLevel = 1;
        public int radishLevel;
        public string selectedSeed = "carrot";
        public string equippedHat = "straw";
        public int seasonIndex;
        public int prestigeCount;
        public List<string> unlockedHats = new List<string>();
        public List<string> unlockedDecor = new List<string>();
        public List<string> featuredMenu = new List<string>();
        public List<PlotState> plots = new List<PlotState>();
        public List<StationState> stations = new List<StationState>();
        public List<StringIntPair> pantry = new List<StringIntPair>();
        public List<StringIntPair> catVisits = new List<StringIntPair>();
        public List<StringIntPair> recipeServed = new List<StringIntPair>();
        public List<StringIntPair> prestigePerks = new List<StringIntPair>();
        public List<StringIntPair> claimedStationMilestones = new List<StringIntPair>();
    }

    /// <summary>
    /// Pure C# simulation engine for Whisker &amp; Sprout: Cozy Farm Bistro.
    /// Decoupled from MonoBehaviour for fast Unity EditMode unit tests and clean MVC separation.
    /// </summary>
    public sealed class BistroGameEngine
    {
        public AmbianceMode Ambiance { get; private set; } = AmbianceMode.Day;
        public double Coins { get; private set; } = 65;
        public int Gems { get; private set; } = 12;
        public int Acorns { get; private set; }
        public int Level { get; private set; } = 1;
        public int Xp { get; private set; }
        public int TotalDishesServed { get; private set; }
        public int TotalCropsHarvested { get; private set; }
        public int GoldenDishesCooked { get; private set; }

        public float BoostCharge { get; private set; } = 55f;
        public float BoostTimer { get; private set; }
        public int ComboCount { get; private set; }
        public float ComboTimer { get; private set; }
        private float _comboDecayTick;

        public int TipJarLevel { get; private set; } = 1;
        public float TipJarCoins { get; private set; } = 18f;
        public int BedsUnlocked { get; private set; } = 2;
        public int TablesUnlocked { get; private set; } = 2;
        public bool TerraceUnlocked { get; private set; }
        public int WaiterLevel { get; private set; } = 1;
        public int PipLevel { get; private set; } = 1;
        public int RadishLevel { get; private set; }

        public string SelectedSeed { get; private set; } = "carrot";
        public string EquippedHat { get; private set; } = "straw";
        public int SeasonIndex { get; private set; }
        public int PrestigeCount { get; private set; }

        public readonly List<string> UnlockedHats = new List<string>();
        public readonly List<string> UnlockedDecor = new List<string>();
        public readonly List<string> FeaturedMenu = new List<string>();
        public readonly List<PlotState> Plots = new List<PlotState>();
        public readonly List<StationState> Stations = new List<StationState>();
        public readonly Dictionary<string, int> Pantry = new Dictionary<string, int>();
        public readonly Dictionary<string, int> CatVisits = new Dictionary<string, int>();
        public readonly Dictionary<string, int> RecipeServed = new Dictionary<string, int>();
        public readonly Dictionary<string, int> PrestigePerks = new Dictionary<string, int>();
        public readonly Dictionary<string, int> ClaimedStationMilestones = new Dictionary<string, int>();

        public OfflineSummary PendingWelcomeBack { get; private set; }

        public event Action OnStateChanged;
        public event Action<int> OnLevelUp;
        public event Action<string, int, bool> OnCropHarvested;
        public event Action<string> OnDecorUnlocked;
        public event Action<string, StationMilestoneDef> OnStationMilestone;
        public event Action OnTerraceUnlocked;
        public event Action<SeasonDef, int> OnSeasonalPrestige;
        public event Action<OfflineSummary> OnOfflineProgressReady;

        private readonly Func<double> _rng;

        public BistroGameEngine(Func<double> rng = null)
        {
            _rng = rng ?? new System.Random().NextDouble;
            Reset();
        }

        public void Reset()
        {
            Ambiance = AmbianceMode.Day;
            Coins = 65;
            Gems = 12;
            Acorns = 0;
            Level = 1;
            Xp = 0;
            TotalDishesServed = 0;
            TotalCropsHarvested = 0;
            GoldenDishesCooked = 0;
            BoostCharge = 55f;
            BoostTimer = 0f;
            ComboCount = 0;
            ComboTimer = 0f;
            _comboDecayTick = 0f;
            TipJarLevel = 1;
            TipJarCoins = 18f;
            BedsUnlocked = 2;
            TablesUnlocked = 2;
            TerraceUnlocked = false;
            WaiterLevel = 1;
            PipLevel = 1;
            RadishLevel = 0;
            SelectedSeed = "carrot";
            EquippedHat = "straw";
            SeasonIndex = 0;
            PrestigeCount = 0;
            PendingWelcomeBack = null;

            UnlockedHats.Clear();
            UnlockedHats.Add("none");
            UnlockedHats.Add("straw");

            UnlockedDecor.Clear();
            FeaturedMenu.Clear();
            FeaturedMenu.Add("carrot_juice");

            Pantry.Clear();
            foreach (var crop in GameCatalog.Crops) Pantry[crop.id] = 0;
            Pantry["carrot"] = 4;
            Pantry["wheat"] = 2;
            Pantry["tomato"] = 2;

            CatVisits.Clear();
            foreach (var cat in GameCatalog.CatBreeds) CatVisits[cat.id] = 0;

            RecipeServed.Clear();
            foreach (var rec in GameCatalog.Recipes) RecipeServed[rec.id] = 0;

            PrestigePerks.Clear();
            foreach (var perk in GameCatalog.PrestigePerks) PrestigePerks[perk.id] = 0;

            ClaimedStationMilestones.Clear();
            foreach (var s in GameCatalog.Stations) ClaimedStationMilestones[s.id] = 0;

            Plots.Clear();
            for (int bed = 0; bed < GameCatalog.BedUnlockCosts.Length; bed++)
            {
                for (int slot = 0; slot < 4; slot++)
                {
                    var p = new PlotState { id = bed * 4 + slot, bedIdx = bed, slotIdx = slot };
                    if (bed == 0)
                    {
                        p.cropId = "carrot";
                        p.progress = slot < 2 ? 1f : 0.65f;
                        p.watered = slot >= 2;
                    }
                    else if (bed == 1 && slot < 2)
                    {
                        p.cropId = "tomato";
                        p.progress = 0.4f;
                        p.watered = true;
                    }
                    Plots.Add(p);
                }
            }

            Stations.Clear();
            foreach (var s in GameCatalog.Stations)
            {
                Stations.Add(new StationState
                {
                    id = s.id,
                    unlocked = s.unlockedByDefault,
                    level = 1,
                });
            }

            OnStateChanged?.Invoke();
        }

        // --- Computed Multipliers ---

        public SeasonDef GetCurrentSeason() => GameCatalog.Seasons[SeasonIndex % GameCatalog.Seasons.Length];

        public MenuSynergyResult GetMenuSynergy() => GameCatalog.EvaluateMenuSynergy(FeaturedMenu);

        public float GetComboMultiplier()
        {
            if (ComboCount < 2) return 1f;
            float step = 0.08f * (1f + GetCurrentSeason().flowBonus);
            return Math.Min(3.0f, 1f + (ComboCount - 1) * step);
        }

        public void RecordCozyFlow(int steps = 1)
        {
            ComboCount = Math.Min(20, ComboCount + steps);
            ComboTimer = 9.0f;
            _comboDecayTick = 0f;
        }

        public float GetCoinMultiplier()
        {
            float hat = GameCatalog.GetHat(EquippedHat).coinBonus;
            float decor = 0f;
            foreach (var id in UnlockedDecor) decor += GameCatalog.GetDecor(id)?.coinBonus ?? 0f;
            float synergy = GetMenuSynergy().coinBonus;
            float season = GetCurrentSeason().coinBonus;
            float prestige = GetPerkLevel("golden_touch") * 0.20f;
            float boost = BoostTimer > 0f ? 2f : 1f;
            float lv = 1f + (Level - 1) * 0.08f;
            return (1f + hat + decor + synergy + season) * (1f + prestige) * boost * lv;
        }

        public float GetGrowthMultiplier()
        {
            float hat = GameCatalog.GetHat(EquippedHat).growthBonus;
            float decor = 0f;
            foreach (var id in UnlockedDecor) decor += GameCatalog.GetDecor(id)?.growthBonus ?? 0f;
            float season = GetCurrentSeason().growthBonus;
            float prestige = GetPerkLevel("sprout_blessing") * 0.18f;
            return 1f + hat + decor + season + prestige;
        }

        public float GetTipRateMultiplier()
        {
            float decor = 0f;
            foreach (var id in UnlockedDecor) decor += GameCatalog.GetDecor(id)?.tipBonus ?? 0f;
            return 1f + decor + GetMenuSynergy().tipBonus + GetCurrentSeason().tipBonus;
        }

        public float GetTipJarCap() => (float)Math.Round(130.0 * Math.Pow(1.65, TipJarLevel - 1));

        public int GetPerkLevel(string perkId) => PrestigePerks.TryGetValue(perkId, out int lv) ? lv : 0;

        public List<RecipeDef> GetAvailableRecipes()
        {
            var list = new List<RecipeDef>();
            foreach (var st in Stations)
            {
                if (!st.unlocked) continue;
                var def = GameCatalog.GetStation(st.id);
                if (def == null) continue;
                foreach (var rid in def.recipes)
                {
                    var rec = GameCatalog.GetRecipe(rid);
                    var crop = rec != null ? GameCatalog.GetCrop(rec.cropId) : null;
                    if (rec != null && crop != null && rec.unlockLevel <= Level && crop.unlockLevel <= Level)
                    {
                        list.Add(rec);
                    }
                }
            }
            if (list.Count == 0) list.Add(GameCatalog.Recipes[0]);
            return list;
        }

        public int GetDishPrice(string recipeId, bool isGolden = false, bool isFarmFresh = false, bool isVip = false, bool includeCombo = true)
        {
            var rec = GameCatalog.GetRecipe(recipeId);
            if (rec == null) return 20;
            var st = Stations.Find(s => s.id == rec.stationId);
            int stLv = st?.level ?? 1;
            float stMult = 1f + (stLv - 1) * 0.32f;
            float msMult = GameCatalog.GetStationMilestoneMultiplier(stLv);
            int stars = GameCatalog.GetRecipeMasteryStars(RecipeServed.TryGetValue(recipeId, out int c) ? c : 0);
            float masteryMult = 1f + stars * 0.15f;
            float featuredMult = FeaturedMenu.Contains(recipeId) ? 1.15f : 1f;

            double price = rec.basePrice * stMult * msMult * masteryMult * featuredMult * GetCoinMultiplier();
            if (includeCombo) price *= GetComboMultiplier();
            if (isFarmFresh) price *= 1.5;
            if (isGolden) price *= 2.25;
            if (isVip) price *= 2.2;
            return Math.Max(1, (int)Math.Round(price));
        }

        public int? GetStationUpgradeCost(string stationId)
        {
            var st = Stations.Find(s => s.id == stationId);
            var def = GameCatalog.GetStation(stationId);
            if (st == null || def == null) return null;
            if (!st.unlocked) return def.unlockCost;
            if (st.level >= GameCatalog.StationMaxLevel) return null;
            double exp = st.level <= 15 ? 1.24 : 1.18;
            return Math.Max(1, (int)Math.Round(def.baseUpgradeCost * Math.Pow(exp, st.level - 1)));
        }

        public bool UpgradeOrUnlockStation(string stationId)
        {
            var st = Stations.Find(s => s.id == stationId);
            int? cost = GetStationUpgradeCost(stationId);
            if (st == null || !cost.HasValue || Coins < cost.Value) return false;
            Coins = Math.Max(0, Coins - cost.Value);
            if (!st.unlocked)
            {
                st.unlocked = true;
                st.level = 1;
                AddXp(25);
            }
            else
            {
                st.level = Math.Min(GameCatalog.StationMaxLevel, st.level + 1);
                AddXp(15);
                int achieved = GameCatalog.GetStationMilestoneCount(st.level);
                int prev = ClaimedStationMilestones.TryGetValue(stationId, out int v) ? v : 0;
                if (achieved > prev)
                {
                    ClaimedStationMilestones[stationId] = achieved;
                    var ms = GameCatalog.StationMilestones[achieved - 1];
                    Gems += ms.gemReward;
                    OnStationMilestone?.Invoke(stationId, ms);
                }
            }
            OnStateChanged?.Invoke();
            return true;
        }

        public bool UnlockTerrace()
        {
            if (TerraceUnlocked || Coins < GameCatalog.TerraceUnlockCost) return false;
            Coins = Math.Max(0, Coins - GameCatalog.TerraceUnlockCost);
            TerraceUnlocked = true;
            AddXp(45);
            OnTerraceUnlocked?.Invoke();
            OnStateChanged?.Invoke();
            return true;
        }

        public bool BuyPantryRestock(string cropId, int qty = 3)
        {
            var crop = GameCatalog.GetCrop(cropId);
            if (crop == null || crop.unlockLevel > Level) return false;
            int bundleCost = Math.Max(12, (int)Math.Round(crop.sellValue * qty * 1.15));
            if (Coins < bundleCost) return false;
            Coins = Math.Max(0, Coins - bundleCost);
            Pantry[cropId] = (Pantry.TryGetValue(cropId, out int cur) ? cur : 0) + qty;
            OnStateChanged?.Invoke();
            return true;
        }

        public int GetBistroGrowthPercent()
        {
            int unlockedStations = 0;
            int milestonesHit = 0;
            foreach (var st in Stations)
            {
                if (!st.unlocked) continue;
                unlockedStations++;
                milestonesHit += GameCatalog.GetStationMilestoneCount(st.level);
            }
            int totalSteps = GameCatalog.Stations.Length + 6 + 1 + 5;
            int completed = unlockedStations + Math.Min(6, TablesUnlocked) + (TerraceUnlocked ? 1 : 0) + Math.Min(5, milestonesHit);
            return Math.Min(100, (int)Math.Round((completed * 100.0) / totalSteps));
        }

        // --- Core Actions ---

        public void Tick(float dtRaw)
        {
            float dt = Math.Clamp(dtRaw, 0f, 0.25f);
            if (BoostTimer > 0f) BoostTimer = Math.Max(0f, BoostTimer - dt);

            if (ComboCount > 0)
            {
                if (ComboTimer > 0f)
                {
                    ComboTimer = Math.Max(0f, ComboTimer - dt);
                }
                else
                {
                    _comboDecayTick += dt;
                    if (_comboDecayTick >= 2.2f)
                    {
                        _comboDecayTick = 0f;
                        ComboCount = Math.Max(0, ComboCount - 1);
                    }
                }
            }

            float passiveTip = (0.55f + TipJarLevel * 0.55f + TablesUnlocked * 0.2f) * GetCoinMultiplier() * GetTipRateMultiplier();
            TipJarCoins = Math.Min(GetTipJarCap(), TipJarCoins + passiveTip * dt);

            float growthMult = GetGrowthMultiplier();
            foreach (var p in Plots)
            {
                if (p.bedIdx >= BedsUnlocked || string.IsNullOrEmpty(p.cropId) || p.progress >= 1f) continue;
                var crop = GameCatalog.GetCrop(p.cropId);
                if (crop == null) continue;
                float waterBonus = p.watered ? 1.85f : 1f;
                p.progress = Math.Min(1f, p.progress + (dt * growthMult * waterBonus) / crop.growTime);
            }
        }

        public bool InteractPlot(int plotId, bool fromHelper = false)
        {
            if (plotId < 0 || plotId >= Plots.Count) return false;
            var plot = Plots[plotId];
            if (plot.bedIdx >= BedsUnlocked) return false;

            if (!string.IsNullOrEmpty(plot.cropId) && plot.progress >= 1f)
            {
                var crop = GameCatalog.GetCrop(plot.cropId);
                int yieldBonus = RadishLevel >= 2 ? 1 : 0;
                int mult = plot.golden ? 2 : 1;
                int qty = (crop.harvestYield + yieldBonus) * mult;
                bool wasGolden = plot.golden;

                Pantry[crop.id] = (Pantry.TryGetValue(crop.id, out int cur) ? cur : 0) + qty;
                TotalCropsHarvested += qty;
                if (wasGolden) Gems += 1;

                plot.cropId = null;
                plot.progress = 0f;
                plot.watered = false;
                plot.golden = false;

                AddXp(crop.xp * mult);
                BoostCharge = Math.Min(100f, BoostCharge + 4f);
                if (!fromHelper) RecordCozyFlow(1);

                OnCropHarvested?.Invoke(crop.id, qty, wasGolden);
                OnStateChanged?.Invoke();
                return true;
            }

            if (string.IsNullOrEmpty(plot.cropId))
            {
                float goldenChance = 0.06f;
                foreach (var did in UnlockedDecor) goldenChance += GameCatalog.GetDecor(did)?.goldenChanceBonus ?? 0f;
                plot.cropId = SelectedSeed;
                plot.progress = 0.04f;
                plot.watered = false;
                plot.golden = _rng() < goldenChance;
                OnStateChanged?.Invoke();
                return true;
            }

            plot.watered = true;
            plot.progress = Math.Min(1f, plot.progress + 0.22f);
            OnStateChanged?.Invoke();
            return true;
        }

        public int CollectTipJar()
        {
            int amt = (int)Math.Floor(TipJarCoins);
            if (amt < 1) return 0;
            TipJarCoins -= amt;
            Coins += amt;
            OnStateChanged?.Invoke();
            return amt;
        }

        public bool ActivateHappyHour()
        {
            if (BoostCharge < 100f || BoostTimer > 0f) return false;
            BoostCharge = 0f;
            BoostTimer = 25f;
            OnStateChanged?.Invoke();
            return true;
        }

        public bool BuyDecor(string decorId)
        {
            var item = GameCatalog.GetDecor(decorId);
            if (item == null || UnlockedDecor.Contains(decorId) || Coins < item.costCoins) return false;
            Coins -= item.costCoins;
            UnlockedDecor.Add(decorId);
            AddXp(30);
            OnDecorUnlocked?.Invoke(decorId);
            OnStateChanged?.Invoke();
            return true;
        }

        public List<string> AutoOptimizeMenu()
        {
            var avail = GetAvailableRecipes();
            FeaturedMenu.Clear();
            if (avail.Count <= 3)
            {
                foreach (var r in avail) FeaturedMenu.Add(r.id);
                OnStateChanged?.Invoke();
                return new List<string>(FeaturedMenu);
            }

            List<string> best = null;
            float bestScore = -1f;
            for (int i = 0; i < avail.Count; i++)
            {
                for (int j = i + 1; j < avail.Count; j++)
                {
                    for (int k = j + 1; k < avail.Count; k++)
                    {
                        var trio = new List<string> { avail[i].id, avail[j].id, avail[k].id };
                        var syn = GameCatalog.EvaluateMenuSynergy(trio);
                        float avgPrice = (avail[i].basePrice + avail[j].basePrice + avail[k].basePrice) / 300f;
                        float score = syn.coinBonus * 4f + syn.speedBonus * 2f + syn.tipBonus * 1.5f + syn.vipBonus * 2f + avgPrice;
                        if (score > bestScore)
                        {
                            bestScore = score;
                            best = trio;
                        }
                    }
                }
            }
            if (best != null) FeaturedMenu.AddRange(best);
            OnStateChanged?.Invoke();
            return new List<string>(FeaturedMenu);
        }

        public bool CanPrestige() => Level >= 5;

        public int GetPendingAcorns()
        {
            if (!CanPrestige()) return 0;
            return Math.Max(2, (int)Math.Floor((Level - 3) * 1.5 + TotalDishesServed / 18.0 + (TablesUnlocked - 1)));
        }

        public bool PerformSeasonalPrestige()
        {
            if (!CanPrestige()) return false;
            int earned = GetPendingAcorns();

            var keptAmbiance = Ambiance;
            int keptGems = Gems;
            var keptHats = new List<string>(UnlockedHats);
            string keptEquippedHat = EquippedHat;
            var keptDecor = new List<string>(UnlockedDecor);
            var keptVisits = new Dictionary<string, int>(CatVisits);
            var keptServed = new Dictionary<string, int>(RecipeServed);
            int nextSeason = (SeasonIndex + 1) % GameCatalog.Seasons.Length;
            int nextPrestige = PrestigeCount + 1;
            int nextAcorns = Acorns + earned;
            var keptPerks = new Dictionary<string, int>(PrestigePerks);

            Reset();

            Ambiance = keptAmbiance;
            Gems = keptGems;
            UnlockedHats.Clear();
            UnlockedHats.AddRange(keptHats);
            EquippedHat = keptEquippedHat;
            UnlockedDecor.Clear();
            UnlockedDecor.AddRange(keptDecor);
            foreach (var kv in keptVisits) CatVisits[kv.Key] = kv.Value;
            foreach (var kv in keptServed) RecipeServed[kv.Key] = kv.Value;
            foreach (var kv in keptPerks) PrestigePerks[kv.Key] = kv.Value;
            SeasonIndex = nextSeason;
            PrestigeCount = nextPrestige;
            Acorns = nextAcorns;
            Coins = 65 + GetPerkLevel("head_start") * 120;

            OnSeasonalPrestige?.Invoke(GetCurrentSeason(), earned);
            OnStateChanged?.Invoke();
            return true;
        }

        public void AddXp(int amount)
        {
            Xp += amount;
            while (Xp >= GameCatalog.XpForLevel(Level))
            {
                Xp -= GameCatalog.XpForLevel(Level);
                Level++;
                Gems += 5;
                OnLevelUp?.Invoke(Level);
            }
        }

        public OfflineSummary ApplyOfflineProgress(double elapsedSecRaw)
        {
            int offlineLv = GetPerkLevel("offline_mastery");
            double maxCapSec = 28800.0 + offlineLv * 7200.0;
            double elapsedSec = Math.Clamp(elapsedSecRaw, 0.0, maxCapSec);
            if (elapsedSec < 15.0) return null;

            float growthMult = GetGrowthMultiplier();
            int ripened = 0;
            foreach (var p in Plots)
            {
                if (p.bedIdx >= BedsUnlocked || string.IsNullOrEmpty(p.cropId) || p.progress >= 1f) continue;
                var crop = GameCatalog.GetCrop(p.cropId);
                if (crop == null) continue;
                float water = p.watered ? 1.85f : 1f;
                p.progress = Math.Min(1f, p.progress + (float)((elapsedSec * growthMult * water) / crop.growTime));
                if (p.progress >= 1f) ripened++;
            }

            int harvestedOffline = 0;
            double helperPower = PipLevel + RadishLevel * 1.6;
            if (helperPower > 0 && elapsedSec >= 60.0)
            {
                int cycles = Math.Min(36, (int)Math.Floor((elapsedSec / 45.0) * (0.45 + helperPower * 0.18)));
                int yieldPer = 2 + (RadishLevel >= 2 ? 1 : 0);
                var unlockedCrops = new List<string>();
                foreach (var c in GameCatalog.Crops) if (c.unlockLevel <= Level) unlockedCrops.Add(c.id);
                for (int i = 0; i < cycles && unlockedCrops.Count > 0; i++)
                {
                    string cid = unlockedCrops[i % unlockedCrops.Count];
                    Pantry[cid] = (Pantry.TryGetValue(cid, out int cur) ? cur : 0) + yieldPer;
                    harvestedOffline += yieldPer;
                }
                TotalCropsHarvested += harvestedOffline;
            }

            int unlockedStations = 0;
            foreach (var st in Stations) if (st.unlocked) unlockedStations++;
            double ratePerSec = (1.25 + unlockedStations * 0.9 + TablesUnlocked * 0.4 + WaiterLevel * 0.25)
                * GetCoinMultiplier() * (1.0 + offlineLv * 0.25);
            int idleCoins = Math.Max(8, (int)Math.Round(elapsedSec * ratePerSec * 0.42));
            Coins += idleCoins;

            float tipBefore = TipJarCoins;
            TipJarCoins = Math.Min(GetTipJarCap(), TipJarCoins + (float)(idleCoins * 0.35 * GetTipRateMultiplier()));

            PendingWelcomeBack = new OfflineSummary
            {
                elapsedSec = (int)Math.Round(elapsedSec),
                coinsEarned = idleCoins,
                tipJarAdded = Math.Max(0, (int)Math.Round(TipJarCoins - tipBefore)),
                cropsRipened = ripened,
                cropsHarvestedOffline = harvestedOffline,
            };
            OnOfflineProgressReady?.Invoke(PendingWelcomeBack);
            OnStateChanged?.Invoke();
            return PendingWelcomeBack;
        }

        public void CollectWelcomeBack()
        {
            PendingWelcomeBack = null;
            OnStateChanged?.Invoke();
        }

        public BistroSaveData Serialize()
        {
            var data = new BistroSaveData
            {
                v = 3,
                savedAtUnixMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                ambiance = (int)Ambiance,
                coins = Coins,
                gems = Gems,
                acorns = Acorns,
                level = Level,
                xp = Xp,
                totalDishesServed = TotalDishesServed,
                totalCropsHarvested = TotalCropsHarvested,
                goldenDishesCooked = GoldenDishesCooked,
                boostCharge = BoostCharge,
                tipJarLevel = TipJarLevel,
                tipJarCoins = TipJarCoins,
                bedsUnlocked = BedsUnlocked,
                tablesUnlocked = TablesUnlocked,
                terraceUnlocked = TerraceUnlocked,
                waiterLevel = WaiterLevel,
                pipLevel = PipLevel,
                radishLevel = RadishLevel,
                selectedSeed = SelectedSeed,
                equippedHat = EquippedHat,
                seasonIndex = SeasonIndex,
                prestigeCount = PrestigeCount,
                unlockedHats = new List<string>(UnlockedHats),
                unlockedDecor = new List<string>(UnlockedDecor),
                featuredMenu = new List<string>(FeaturedMenu),
                plots = new List<PlotState>(Plots),
                stations = new List<StationState>(Stations),
            };
            foreach (var kv in Pantry) data.pantry.Add(new StringIntPair { key = kv.Key, value = kv.Value });
            foreach (var kv in CatVisits) data.catVisits.Add(new StringIntPair { key = kv.Key, value = kv.Value });
            foreach (var kv in RecipeServed) data.recipeServed.Add(new StringIntPair { key = kv.Key, value = kv.Value });
            foreach (var kv in PrestigePerks) data.prestigePerks.Add(new StringIntPair { key = kv.Key, value = kv.Value });
            foreach (var kv in ClaimedStationMilestones) data.claimedStationMilestones.Add(new StringIntPair { key = kv.Key, value = kv.Value });
            return data;
        }

        public bool Hydrate(BistroSaveData data, long? nowUnixMs = null)
        {
            if (data == null || data.v < 1 || data.v > 4) return false;

            Ambiance = (AmbianceMode)Math.Clamp(data.ambiance, 0, 2);
            Coins = Math.Max(0, data.coins);
            Gems = Math.Max(0, data.gems);
            Acorns = Math.Max(0, data.acorns);
            Level = Math.Max(1, data.level);
            Xp = Math.Max(0, data.xp);
            TotalDishesServed = Math.Max(0, data.totalDishesServed);
            TotalCropsHarvested = Math.Max(0, data.totalCropsHarvested);
            GoldenDishesCooked = Math.Max(0, data.goldenDishesCooked);
            BoostCharge = Math.Clamp(data.boostCharge, 0f, 100f);
            TipJarLevel = Math.Max(1, data.tipJarLevel);
            TipJarCoins = Math.Clamp(data.tipJarCoins, 0f, GetTipJarCap());
            BedsUnlocked = Math.Clamp(data.bedsUnlocked, 2, GameCatalog.BedUnlockCosts.Length);
            TablesUnlocked = Math.Clamp(data.tablesUnlocked, 2, 6);
            TerraceUnlocked = data.terraceUnlocked;
            WaiterLevel = Math.Max(1, data.waiterLevel);
            PipLevel = Math.Max(0, data.pipLevel);
            RadishLevel = Math.Max(0, data.radishLevel);
            SelectedSeed = string.IsNullOrEmpty(data.selectedSeed) ? "carrot" : data.selectedSeed;
            EquippedHat = string.IsNullOrEmpty(data.equippedHat) ? "straw" : data.equippedHat;
            SeasonIndex = Math.Max(0, data.seasonIndex) % GameCatalog.Seasons.Length;
            PrestigeCount = Math.Max(0, data.prestigeCount);

            if (data.unlockedHats != null && data.unlockedHats.Count > 0)
            {
                UnlockedHats.Clear();
                UnlockedHats.AddRange(data.unlockedHats);
            }
            if (data.unlockedDecor != null)
            {
                UnlockedDecor.Clear();
                UnlockedDecor.AddRange(data.unlockedDecor);
            }
            if (data.featuredMenu != null && data.featuredMenu.Count > 0)
            {
                FeaturedMenu.Clear();
                FeaturedMenu.AddRange(data.featuredMenu);
            }
            if (data.pantry != null) foreach (var p in data.pantry) Pantry[p.key] = Math.Max(0, p.value);
            if (data.catVisits != null) foreach (var p in data.catVisits) CatVisits[p.key] = Math.Max(0, p.value);
            if (data.recipeServed != null) foreach (var p in data.recipeServed) RecipeServed[p.key] = Math.Max(0, p.value);
            if (data.prestigePerks != null) foreach (var p in data.prestigePerks) PrestigePerks[p.key] = Math.Max(0, p.value);
            if (data.claimedStationMilestones != null) foreach (var p in data.claimedStationMilestones) ClaimedStationMilestones[p.key] = Math.Max(0, p.value);

            long now = nowUnixMs ?? DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            if (data.savedAtUnixMs > 0 && now > data.savedAtUnixMs)
            {
                ApplyOfflineProgress((now - data.savedAtUnixMs) / 1000.0);
            }

            OnStateChanged?.Invoke();
            return true;
        }
    }
}
