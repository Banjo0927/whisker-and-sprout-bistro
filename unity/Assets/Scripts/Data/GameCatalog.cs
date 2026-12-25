using System;
using System.Collections.Generic;

namespace WhiskerSprout.Data
{
    public enum FlavorTag
    {
        Fresh,
        Hearty,
        Sweet,
        Cozy
    }

    public enum AmbianceMode
    {
        Day,
        Sunset,
        Night
    }

    public enum SeasonId
    {
        Spring,
        Summer,
        Autumn,
        Winter
    }

    [Serializable]
    public sealed class CropDef
    {
        public string id;
        public string name;
        public string shortName;
        public float growTime;
        public int harvestYield;
        public int sellValue;
        public int unlockLevel;
        public int xp;
    }

    public enum KitchenZone
    {
        LeftPrep,
        CenterOven,
        RightDispenser
    }

    [Serializable]
    public sealed class StationDef
    {
        public string id;
        public string name;
        public string shortName;
        public int unlockCost;
        public int baseUpgradeCost;
        public bool unlockedByDefault;
        public string[] recipes;
        public int slot;
        public int capacity = 1;
        public KitchenZone kitchenZone = KitchenZone.LeftPrep;
    }

    [Serializable]
    public sealed class RecipeDef
    {
        public string id;
        public string name;
        public string desc;
        public string stationId;
        public string cropId;
        public FlavorTag[] tags;
        public int basePrice;
        public float cookTime;
        public int xp;
        public int unlockLevel;
    }

    [Serializable]
    public sealed class CatBreedDef
    {
        public string id;
        public string name;
        public string title;
        public string bio;
        public string postcardTitle;
        public string postcardNote;
        public string favRecipe;
        public int milestoneVisits;
        public int gemReward;
        public bool isVip;
    }

    [Serializable]
    public sealed class HatDef
    {
        public string id;
        public string name;
        public int costGems;
        public string bonusText;
        public float coinBonus;
        public float growthBonus;
    }

    [Serializable]
    public sealed class DecorDef
    {
        public string id;
        public string scene; // "bistro" or "meadow"
        public string name;
        public int costCoins;
        public string bonusText;
        public float coinBonus;
        public float tipBonus;
        public float speedBonus;
        public float growthBonus;
        public float vipBonus;
        public float goldenChanceBonus;
    }

    [Serializable]
    public sealed class SeasonDef
    {
        public SeasonId id;
        public string name;
        public string bonusText;
        public float coinBonus;
        public float growthBonus;
        public float tipBonus;
        public float vipBonus;
        public float flowBonus;
    }

    [Serializable]
    public sealed class PrestigePerkDef
    {
        public string id;
        public string name;
        public string desc;
        public int baseCost;
        public int maxLevel;
    }

    [Serializable]
    public sealed class ActiveSynergy
    {
        public string id;
        public string name;
        public string desc;
    }

    [Serializable]
    public sealed class MenuSynergyResult
    {
        public List<string> featuredIds = new List<string>();
        public List<ActiveSynergy> activeSynergies = new List<ActiveSynergy>();
        public float coinBonus;
        public float speedBonus;
        public float tipBonus;
        public float vipBonus;
    }

    [Serializable]
    public sealed class StationMilestoneDef
    {
        public int level;
        public float mult;
        public int gemReward;
        public string label;
    }

    /// <summary>
    /// Complete 1:1 C# port of Whisker &amp; Sprout Bistro's data catalog (crops, 5 stations,
    /// 10 recipes, station milestones, flavor synergies, 11 cat friends + postcards, hats, decor, seasons, and perks).
    /// </summary>
    public static class GameCatalog
    {
        public const int StationMaxLevel = 100;
        public const int TerraceUnlockCost = 420;
        public static readonly int[] RecipeMasteryThresholds = { 4, 12, 28 };
        public static readonly int[] BedUnlockCosts = { 0, 0, 75, 180, 360, 680, 1200, 2100, 3600 };
        public static readonly int[] TableUnlockCosts = { 0, 0, 110, 260, 520, 920 };

        public static readonly StationMilestoneDef[] StationMilestones =
        {
            new StationMilestoneDef { level = 10,  mult = 1.5f, gemReward = 2,  label = "Cozy Star" },
            new StationMilestoneDef { level = 25,  mult = 2.0f, gemReward = 3,  label = "Local Favorite" },
            new StationMilestoneDef { level = 50,  mult = 2.5f, gemReward = 5,  label = "Signature Craft" },
            new StationMilestoneDef { level = 75,  mult = 3.2f, gemReward = 8,  label = "Master Kitchen" },
            new StationMilestoneDef { level = 100, mult = 4.5f, gemReward = 12, label = "Golden Legend" },
        };

        public static readonly CropDef[] Crops =
        {
            new CropDef { id = "carrot",   name = "Sweet Carrot",  shortName = "Carrot", growTime = 4.5f,  harvestYield = 2, sellValue = 8,  unlockLevel = 1, xp = 6  },
            new CropDef { id = "wheat",    name = "Fluffy Wheat",  shortName = "Wheat",  growTime = 5.5f,  harvestYield = 2, sellValue = 10, unlockLevel = 1, xp = 7  },
            new CropDef { id = "tomato",   name = "Sun Tomato",    shortName = "Tomato", growTime = 6.5f,  harvestYield = 2, sellValue = 14, unlockLevel = 1, xp = 9  },
            new CropDef { id = "potato",   name = "Cloud Potato",  shortName = "Potato", growTime = 8.0f,  harvestYield = 2, sellValue = 18, unlockLevel = 2, xp = 12 },
            new CropDef { id = "berry",    name = "Sweet Berry",   shortName = "Berry",  growTime = 9.5f,  harvestYield = 2, sellValue = 26, unlockLevel = 3, xp = 16 },
            new CropDef { id = "mushroom", name = "Moon Shroom",   shortName = "Shroom", growTime = 11.5f, harvestYield = 2, sellValue = 36, unlockLevel = 4, xp = 22 },
        };

        public static readonly StationDef[] Stations =
        {
            new StationDef { id = "juicer",    name = "Juice & Salad Bar",       shortName = "Juice Bar", unlockCost = 0,   baseUpgradeCost = 45,  unlockedByDefault = true,  recipes = new[] { "carrot_juice", "tomato_salad" },  slot = 0, capacity = 1, kitchenZone = KitchenZone.LeftPrep },
            new StationDef { id = "sandwich",  name = "Bagel & Toast Counter",   shortName = "Toast Bar", unlockCost = 90,  baseUpgradeCost = 110, unlockedByDefault = false, recipes = new[] { "garden_bagel", "sprout_sandwich" }, slot = 1, capacity = 1, kitchenZone = KitchenZone.LeftPrep },
            new StationDef { id = "skillet",   name = "Cozy Skillet Stove",      shortName = "Skillet",   unlockCost = 260, baseUpgradeCost = 240, unlockedByDefault = false, recipes = new[] { "tomato_pasta", "potato_soup" },     slot = 2, capacity = 1, kitchenZone = KitchenZone.CenterOven },
            new StationDef { id = "hearth",    name = "Sweet Hearth & Grill",    shortName = "Hearth",    unlockCost = 580, baseUpgradeCost = 460, unlockedByDefault = false, recipes = new[] { "berry_cake", "shroom_burger" },     slot = 3, capacity = 1, kitchenZone = KitchenZone.CenterOven },
            new StationDef { id = "drink_bar", name = "Milkshake & Coffee Bar",  shortName = "Shake Bar", unlockCost = 150, baseUpgradeCost = 145, unlockedByDefault = false, recipes = new[] { "berry_milkshake", "catpuccino" },   slot = 4, capacity = 2, kitchenZone = KitchenZone.RightDispenser },
        };

        public static readonly RecipeDef[] Recipes =
        {
            new RecipeDef { id = "carrot_juice",    name = "Carrot Fizz Juice",     desc = "Chilled sweet carrot nectar with a fizzy citrus twist.",        stationId = "juicer",    cropId = "carrot",   tags = new[] { FlavorTag.Fresh, FlavorTag.Sweet },   basePrice = 24,  cookTime = 3.4f, xp = 12, unlockLevel = 1 },
            new RecipeDef { id = "tomato_salad",    name = "Sunny Garden Salad",    desc = "Crisp meadow greens tossed with sun-ripened tomatoes.",         stationId = "juicer",    cropId = "tomato",   tags = new[] { FlavorTag.Fresh },                    basePrice = 36,  cookTime = 4.0f, xp = 16, unlockLevel = 1 },
            new RecipeDef { id = "garden_bagel",    name = "Toasty Honey Bagel",    desc = "Chewy golden wheat bagel glazed with warm meadow honey.",       stationId = "sandwich",  cropId = "wheat",    tags = new[] { FlavorTag.Sweet, FlavorTag.Hearty },  basePrice = 54,  cookTime = 4.4f, xp = 22, unlockLevel = 1 },
            new RecipeDef { id = "berry_milkshake", name = "Creamy Cherry Shake",   desc = "Whipped oat-cream milkshake crowned with a sweet ruby cherry.", stationId = "drink_bar", cropId = "wheat",    tags = new[] { FlavorTag.Sweet, FlavorTag.Fresh },   basePrice = 68,  cookTime = 3.3f, xp = 24, unlockLevel = 1 },
            new RecipeDef { id = "sprout_sandwich", name = "Sprout Club Sandwich",  desc = "Triple-decker toasted club layered with juicy sun tomatoes.",   stationId = "sandwich",  cropId = "tomato",   tags = new[] { FlavorTag.Fresh, FlavorTag.Hearty },  basePrice = 72,  cookTime = 5.0f, xp = 28, unlockLevel = 2 },
            new RecipeDef { id = "tomato_pasta",    name = "Creamy Tomato Pasta",   desc = "Silky ribbon pasta simmered in rich heirloom tomato cream.",    stationId = "skillet",   cropId = "tomato",   tags = new[] { FlavorTag.Hearty },                   basePrice = 115, cookTime = 5.6f, xp = 38, unlockLevel = 2 },
            new RecipeDef { id = "potato_soup",     name = "Cloud Potato Chowder",  desc = "Velvety warm potato chowder topped with fresh garden herbs.",   stationId = "skillet",   cropId = "potato",   tags = new[] { FlavorTag.Hearty, FlavorTag.Cozy },   basePrice = 145, cookTime = 6.2f, xp = 46, unlockLevel = 2 },
            new RecipeDef { id = "catpuccino",      name = "Velvet Catpuccino",     desc = "Foamy roasted berry-cream latte with adorable kitty foam art.", stationId = "drink_bar", cropId = "berry",    tags = new[] { FlavorTag.Sweet, FlavorTag.Cozy },    basePrice = 185, cookTime = 4.1f, xp = 54, unlockLevel = 3 },
            new RecipeDef { id = "berry_cake",      name = "Berry Cream Shortcake", desc = "Fluffy sponge cake crowned with whipped cream and berries.",    stationId = "hearth",    cropId = "berry",    tags = new[] { FlavorTag.Sweet, FlavorTag.Cozy },    basePrice = 220, cookTime = 6.8f, xp = 64, unlockLevel = 3 },
            new RecipeDef { id = "shroom_burger",   name = "Royal Shroom Burger",   desc = "Savory glazed moon-shroom burger on a toasted brioche bun.",    stationId = "hearth",    cropId = "mushroom", tags = new[] { FlavorTag.Hearty, FlavorTag.Cozy },   basePrice = 295, cookTime = 7.4f, xp = 82, unlockLevel = 4 },
        };

        public static readonly CatBreedDef[] CatBreeds =
        {
            new CatBreedDef { id = "calico",       name = "Mochi",       title = "Sunny Napper",       bio = "Naps in warm sunbeams and purrs whenever fresh carrots crunch.",       postcardTitle = "Postcard from the Windowsill", postcardNote = "\"Dear Bistro Friend, your Carrot Fizz tastes like a warm afternoon nap! — Mochi\"",          favRecipe = "carrot_juice",    milestoneVisits = 3, gemReward = 3, isVip = false },
            new CatBreedDef { id = "tuxedo",       name = "Bento",       title = "Dapper Regular",     bio = "Wears a natural tuxedo and never misses morning bagel hour.",          postcardTitle = "Morning Commute Note",         postcardNote = "\"My whiskers twitch with joy every time I smell toasted honey bagels. — Bento\"",            favRecipe = "garden_bagel",    milestoneVisits = 3, gemReward = 3, isVip = false },
            new CatBreedDef { id = "tabby",        name = "Marmalade",   title = "Meadow Explorer",    bio = "Chases butterflies across Sprout Meadow right before lunch.",          postcardTitle = "Pressed Clover Card",          postcardNote = "\"Found a four-leaf clover near Bed #2! Sharing half my luck today. — Marmalade\"",           favRecipe = "tomato_salad",    milestoneVisits = 3, gemReward = 3, isVip = false },
            new CatBreedDef { id = "persian",      name = "Cloud",       title = "Fluffy Daydreamer",  bio = "So fluffy she looks like a tiny cumulus cloud floating to her seat.",  postcardTitle = "Cloud-Shaped Doodle",          postcardNote = "\"Your potato chowder is almost as soft as my tail. — Cloud\"",                               favRecipe = "potato_soup",     milestoneVisits = 4, gemReward = 4, isVip = false },
            new CatBreedDef { id = "lavender",     name = "Taro",        title = "Cozy Poet",          bio = "Doodles tiny haikus on gingham napkins while slurping pasta.",         postcardTitle = "Napkin Haiku #14",             postcardNote = "\"Warm bowl in soft light / Little paws knead gentle dough / Home smells like sprouts.\"",    favRecipe = "tomato_pasta",    milestoneVisits = 4, gemReward = 4, isVip = false },
            new CatBreedDef { id = "siamese",      name = "Latte",       title = "Gentle Connoisseur", bio = "Sniffs out organic farm-fresh sprouts from three blocks away.",        postcardTitle = "Bistro Tasting Ledger",        postcardNote = "\"Crispness: 10/10. Cozy ambiance: 11/10. Taste the meadow morning! — Latte\"",               favRecipe = "sprout_sandwich", milestoneVisits = 4, gemReward = 4, isVip = false },
            new CatBreedDef { id = "sakura",       name = "Sakura",      title = "Blossom Painter",    bio = "Paints watercolor flowers and adores sweet berry shortcake.",          postcardTitle = "Watercolor Sketch",            postcardNote = "\"Painted your archway during golden hour! Always feels like spring. — Sakura\"",             favRecipe = "berry_cake",      milestoneVisits = 4, gemReward = 4, isVip = false },
            new CatBreedDef { id = "gray_striped", name = "Pebble",      title = "Milkshake Fanatic",  bio = "Always first through the wooden archway whenever cold shakes swirl.",  postcardTitle = "Striped Coaster Sketch",       postcardNote = "\"Two cherry shakes and a cozy chair by the archway — pure purrfection! — Pebble\"",          favRecipe = "berry_milkshake", milestoneVisits = 3, gemReward = 3, isVip = false },
            new CatBreedDef { id = "brown_tabby",  name = "Chestnut",    title = "Terrace Regular",    bio = "Loves sipping warm catpuccinos on the sunlit wooden terrace.",         postcardTitle = "Pressed Leaf Postcard",        postcardNote = "\"The wooden terrace breeze and foam art here beat every cafe in town! — Chestnut\"",         favRecipe = "catpuccino",      milestoneVisits = 4, gemReward = 4, isVip = false },
            new CatBreedDef { id = "chef_truffle", name = "Sir Truffle", title = "VIP Gourmet Critic", bio = "Travels by train to award stars and sparkling gems to cozy bistros.",  postcardTitle = "Golden Whisker Review",        postcardNote = "\"Magnificent! A humble farm-to-bistro gem with unmistakable heart! — Sir Truffle\"",         favRecipe = "potato_soup",     milestoneVisits = 2, gemReward = 5, isVip = true  },
            new CatBreedDef { id = "lion_vip",     name = "King Leo",    title = "VIP Royal Foodie",   bio = "Generous lion-mane kitty who tips extravagantly for hearty feasts!",   postcardTitle = "Royal Decree of Coziness",     postcardNote = "\"By royal paw, Whisker & Sprout is the coziest dining hall in the kingdom! — King Leo\"",    favRecipe = "shroom_burger",   milestoneVisits = 2, gemReward = 6, isVip = true  },
        };

        public static readonly HatDef[] Hats =
        {
            new HatDef { id = "none",  name = "Natural Whiskers",     costGems = 0,  bonusText = "Cozy classic look",                 coinBonus = 0f,    growthBonus = 0f    },
            new HatDef { id = "straw", name = "Sunny Straw Hat",      costGems = 0,  bonusText = "+8% Farm Growth",                   coinBonus = 0f,    growthBonus = 0.08f },
            new HatDef { id = "toque", name = "Puffy Chef Toque",     costGems = 8,  bonusText = "+12% Dish Value",                   coinBonus = 0.12f, growthBonus = 0f    },
            new HatDef { id = "frog",  name = "Happy Frog Cap",       costGems = 14, bonusText = "+15% Sprout Speed & +5% Coins",     coinBonus = 0.05f, growthBonus = 0.15f },
            new HatDef { id = "bee",   name = "Bumble Sprout Hood",   costGems = 18, bonusText = "+18% Sprout Speed & +10% Coins",    coinBonus = 0.10f, growthBonus = 0.18f },
            new HatDef { id = "berry", name = "Berry Beret",          costGems = 22, bonusText = "+22% Dish Value",                   coinBonus = 0.22f, growthBonus = 0f    },
            new HatDef { id = "lion",  name = "Fluffy Lion Hood",     costGems = 32, bonusText = "+32% All Dish & VIP Tips",          coinBonus = 0.32f, growthBonus = 0f    },
            new HatDef { id = "crown", name = "Golden Whisker Crown", costGems = 48, bonusText = "+45% Coins & +15% Growth!",         coinBonus = 0.45f, growthBonus = 0.15f },
        };

        public static readonly DecorDef[] DecorItems =
        {
            new DecorDef { id = "woven_rug",       scene = "bistro", name = "Peach Gingham Rug",     costCoins = 120, bonusText = "+10% All Dish Coins",                 coinBonus = 0.10f },
            new DecorDef { id = "fairy_lights",    scene = "bistro", name = "Warm Fairy Lights",     costCoins = 220, bonusText = "+18% Honey-Paw Tip Rate",             tipBonus = 0.18f },
            new DecorDef { id = "potted_monstera", scene = "bistro", name = "Sunlit Monstera Corner",costCoins = 340, bonusText = "+14% Kitchen Cook Speed",             speedBonus = 0.14f },
            new DecorDef { id = "vinyl_player",    scene = "bistro", name = "Lo-Fi Vinyl Corner",    costCoins = 520, bonusText = "+18% Coins & +5% VIP Chance",         coinBonus = 0.18f, vipBonus = 0.05f },
            new DecorDef { id = "garden_fountain", scene = "meadow", name = "Froggy Birdbath",       costCoins = 280, bonusText = "+20% Sprout Meadow Growth",           growthBonus = 0.20f },
            new DecorDef { id = "flower_arch",     scene = "meadow", name = "Blossom Meadow Arch",   costCoins = 460, bonusText = "+15% Growth & +8% Golden Sprouts",    growthBonus = 0.15f, goldenChanceBonus = 0.08f },
        };

        public static readonly SeasonDef[] Seasons =
        {
            new SeasonDef { id = SeasonId.Spring, name = "Spring Blossom", bonusText = "+10% Sprout Meadow Growth",  growthBonus = 0.10f },
            new SeasonDef { id = SeasonId.Summer, name = "Summer Sun",     bonusText = "+10% All Dish Coins",        coinBonus = 0.10f },
            new SeasonDef { id = SeasonId.Autumn, name = "Autumn Maple",   bonusText = "+15% Tips & Crate Rewards",  tipBonus = 0.15f },
            new SeasonDef { id = SeasonId.Winter, name = "Winter Cocoa",   bonusText = "+15% Cozy Flow & VIP Tips",  vipBonus = 0.05f, flowBonus = 0.15f },
        };

        public static readonly PrestigePerkDef[] PrestigePerks =
        {
            new PrestigePerkDef { id = "head_start",      name = "Grand Opening Nest Egg", desc = "Start each season with +120 extra Paw Coins per level.",           baseCost = 1, maxLevel = 5 },
            new PrestigePerkDef { id = "golden_touch",    name = "Golden Whisker Aura",    desc = "Permanent +20% all coins earned per level.",                       baseCost = 1, maxLevel = 5 },
            new PrestigePerkDef { id = "sprout_blessing", name = "Ancestral Soil",         desc = "Permanent +18% Meadow crop growth speed per level.",               baseCost = 1, maxLevel = 5 },
            new PrestigePerkDef { id = "vip_magnet",      name = "Gourmet Reputation",     desc = "+6% VIP guest chance & +15% VIP Craving bonus per level.",         baseCost = 2, maxLevel = 4 },
            new PrestigePerkDef { id = "offline_mastery", name = "Cozy Night Shift",       desc = "+25% offline earnings & +2h max offline cap per level.",           baseCost = 2, maxLevel = 4 },
        };

        public static CropDef GetCrop(string id) => Array.Find(Crops, c => c.id == id);
        public static StationDef GetStation(string id) => Array.Find(Stations, s => s.id == id);
        public static RecipeDef GetRecipe(string id) => Array.Find(Recipes, r => r.id == id);
        public static HatDef GetHat(string id) => Array.Find(Hats, h => h.id == id) ?? Hats[0];
        public static DecorDef GetDecor(string id) => Array.Find(DecorItems, d => d.id == id);
        public static PrestigePerkDef GetPerk(string id) => Array.Find(PrestigePerks, p => p.id == id);

        public static float GetStationMilestoneMultiplier(int level)
        {
            float mult = 1f;
            for (int i = 0; i < StationMilestones.Length; i++)
            {
                if (level >= StationMilestones[i].level) mult = StationMilestones[i].mult;
            }
            return mult;
        }

        public static int GetStationMilestoneCount(int level)
        {
            int count = 0;
            for (int i = 0; i < StationMilestones.Length; i++)
            {
                if (level >= StationMilestones[i].level) count++;
            }
            return count;
        }

        public static int GetRecipeMasteryStars(int servedCount)
        {
            int stars = 0;
            for (int i = 0; i < RecipeMasteryThresholds.Length; i++)
            {
                if (servedCount >= RecipeMasteryThresholds[i]) stars++;
            }
            return stars;
        }

        public static int XpForLevel(int level)
        {
            return (int)Math.Floor(80.0 * Math.Pow(1.42, Math.Max(0, level - 1)));
        }

        private static string GetAlphaSuffix(int tierIndex)
        {
            int idx = tierIndex;
            string suffix = "";
            do
            {
                suffix = (char)('a' + (idx % 26)) + suffix;
                idx = (idx / 26) - 1;
            } while (idx >= 0);
            return suffix;
        }

        public static string FormatNumber(double value)
        {
            if (double.IsNaN(value) || double.IsInfinity(value) || value <= 0) return "0";
            double floored = Math.Floor(value);
            if (floored < 1000.0) return ((long)floored).ToString(System.Globalization.CultureInfo.InvariantCulture);

            int tier = (int)Math.Floor(Math.Log10(floored) / 3.0) - 1;
            double divisor = Math.Pow(1000.0, tier + 1);
            double scaled = floored / divisor;
            int finalTier = tier;

            if (scaled >= 999.995)
            {
                scaled /= 1000.0;
                finalTier += 1;
            }

            string suffix = GetAlphaSuffix(finalTier);
            var inv = System.Globalization.CultureInfo.InvariantCulture;
            if (scaled < 10.0) return scaled.ToString("0.00", inv) + suffix;
            if (scaled < 100.0) return scaled.ToString("0.0", inv) + suffix;
            string raw = scaled.ToString("0.00", inv).TrimEnd('0').TrimEnd('.');
            return raw + suffix;
        }

        public static MenuSynergyResult EvaluateMenuSynergy(IReadOnlyList<string> featuredRecipeIds)
        {
            var result = new MenuSynergyResult();
            if (featuredRecipeIds == null) return result;

            var seen = new HashSet<string>();
            var tagCounts = new Dictionary<FlavorTag, int>();

            for (int i = 0; i < featuredRecipeIds.Count && result.featuredIds.Count < 3; i++)
            {
                string id = featuredRecipeIds[i];
                if (!seen.Add(id)) continue;
                var rec = GetRecipe(id);
                if (rec == null) continue;
                result.featuredIds.Add(id);

                if (rec.tags != null)
                {
                    foreach (var tag in rec.tags)
                    {
                        tagCounts[tag] = tagCounts.TryGetValue(tag, out int c) ? c + 1 : 1;
                    }
                }
            }

            if (result.featuredIds.Count == 3)
            {
                result.coinBonus += 0.12f;
                result.activeSynergies.Add(new ActiveSynergy { id = "tasting_trio", name = "Chef's Tasting Trio", desc = "+12% All Dish Coins" });
            }

            int fresh = tagCounts.TryGetValue(FlavorTag.Fresh, out int fc) ? fc : 0;
            if (fresh >= 3)
            {
                result.coinBonus += 0.32f;
                result.speedBonus += 0.15f;
                result.activeSynergies.Add(new ActiveSynergy { id = "fresh_3", name = "Garden Fresh III", desc = "+32% Coins & +15% Cook Speed" });
            }
            else if (fresh >= 2)
            {
                result.coinBonus += 0.18f;
                result.activeSynergies.Add(new ActiveSynergy { id = "fresh_2", name = "Garden Fresh II", desc = "+18% Dish Coins" });
            }

            int hearty = tagCounts.TryGetValue(FlavorTag.Hearty, out int hc) ? hc : 0;
            if (hearty >= 3)
            {
                result.coinBonus += 0.36f;
                result.tipBonus += 0.20f;
                result.activeSynergies.Add(new ActiveSynergy { id = "hearty_3", name = "Hearty Comfort III", desc = "+36% Coins & +20% Tips" });
            }
            else if (hearty >= 2)
            {
                result.coinBonus += 0.20f;
                result.activeSynergies.Add(new ActiveSynergy { id = "hearty_2", name = "Hearty Comfort II", desc = "+20% Dish Coins" });
            }

            int sweet = tagCounts.TryGetValue(FlavorTag.Sweet, out int sc) ? sc : 0;
            if (sweet >= 3)
            {
                result.coinBonus += 0.25f;
                result.tipBonus += 0.35f;
                result.activeSynergies.Add(new ActiveSynergy { id = "sweet_3", name = "Sweet Treat III", desc = "+25% Coins & +35% Tips" });
            }
            else if (sweet >= 2)
            {
                result.coinBonus += 0.12f;
                result.tipBonus += 0.18f;
                result.activeSynergies.Add(new ActiveSynergy { id = "sweet_2", name = "Sweet Treat II", desc = "+12% Coins & +18% Tips" });
            }

            int cozy = tagCounts.TryGetValue(FlavorTag.Cozy, out int cc) ? cc : 0;
            if (cozy >= 3)
            {
                result.coinBonus += 0.42f;
                result.vipBonus += 0.12f;
                result.activeSynergies.Add(new ActiveSynergy { id = "cozy_3", name = "Cozy Evening III", desc = "+42% Coins & +12% VIP Chance" });
            }
            else if (cozy >= 2)
            {
                result.coinBonus += 0.22f;
                result.vipBonus += 0.06f;
                result.activeSynergies.Add(new ActiveSynergy { id = "cozy_2", name = "Cozy Evening II", desc = "+22% Coins & +6% VIP Chance" });
            }

            return result;
        }
    }
}
