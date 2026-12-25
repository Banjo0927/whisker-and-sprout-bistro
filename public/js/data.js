// Cozy Farm-to-Bistro Game Data & Constants (v5 — Cozy U-Shaped Kitchen & Relay Edition)

export const PALETTE = {
  cream: '#FFF5E4',
  creamTileA: '#FFF6E6',
  creamTileB: '#F8E6CF',
  pastelPink: '#F5C4C8',
  peach: '#F3B39D',
  mint: '#A9D4B1',
  grass: '#D6E4A4',
  warmWood: '#C38D70',
  outline: '#6B4842',
  gold: '#F4C65D',
  skyBlue: '#5B9BD5',
  skyBlueLight: '#8EC5EC',
  coralOven: '#ED6A62',
  coralOvenDark: '#D15149',
  roadBlue: '#BACBE0',
};

export const STATION_MAX_LEVEL = 100;

export const STATION_MILESTONES = [
  { level: 10, mult: 1.5, gemReward: 2, label: 'Cozy Star' },
  { level: 25, mult: 2.0, gemReward: 3, label: 'Local Favorite' },
  { level: 50, mult: 2.5, gemReward: 5, label: 'Signature Craft' },
  { level: 75, mult: 3.2, gemReward: 8, label: 'Master Kitchen' },
  { level: 100, mult: 4.5, gemReward: 12, label: 'Golden Legend' },
];

export const TERRACE_UNLOCK_COST = 420;

export const CROPS = {
  carrot: {
    id: 'carrot',
    name: 'Sweet Carrot',
    shortName: 'Carrot',
    emoji: '🥕',
    growTime: 4.5,
    harvestYield: 2,
    sellValue: 8,
    unlockLevel: 1,
    color: '#F2934B',
    accent: '#82B95B',
    xp: 6,
  },
  wheat: {
    id: 'wheat',
    name: 'Fluffy Wheat',
    shortName: 'Wheat',
    emoji: '🌾',
    growTime: 5.5,
    harvestYield: 2,
    sellValue: 10,
    unlockLevel: 1,
    color: '#F2C96B',
    accent: '#D8A24A',
    xp: 7,
  },
  tomato: {
    id: 'tomato',
    name: 'Sun Tomato',
    shortName: 'Tomato',
    emoji: '🍅',
    growTime: 6.5,
    harvestYield: 2,
    sellValue: 14,
    unlockLevel: 1,
    color: '#EC6A64',
    accent: '#68A955',
    xp: 9,
  },
  potato: {
    id: 'potato',
    name: 'Cloud Potato',
    shortName: 'Potato',
    emoji: '🥔',
    growTime: 8.0,
    harvestYield: 2,
    sellValue: 18,
    unlockLevel: 2,
    color: '#D8B384',
    accent: '#B78C5D',
    xp: 12,
  },
  berry: {
    id: 'berry',
    name: 'Sweet Berry',
    shortName: 'Berry',
    emoji: '🍓',
    growTime: 9.5,
    harvestYield: 2,
    sellValue: 26,
    unlockLevel: 3,
    color: '#F26B8A',
    accent: '#78B95E',
    xp: 16,
  },
  mushroom: {
    id: 'mushroom',
    name: 'Moon Shroom',
    shortName: 'Shroom',
    emoji: '🍄',
    growTime: 11.5,
    harvestYield: 2,
    sellValue: 36,
    unlockLevel: 4,
    color: '#C78E75',
    accent: '#F5E4D0',
    xp: 22,
  },
};

export const CROP_ORDER = ['carrot', 'wheat', 'tomato', 'potato', 'berry', 'mushroom'];

export const STATIONS = [
  {
    id: 'juicer',
    name: 'Juice & Salad Bar',
    shortName: 'Juice Bar',
    unlockCost: 0,
    baseUpgradeCost: 45,
    unlockedByDefault: true,
    recipes: ['carrot_juice', 'tomato_salad'],
    slot: 0,
    color: '#F4C65D',
    capacity: 1,
    kitchenZone: 'left_prep',
  },
  {
    id: 'sandwich',
    name: 'Bagel & Toast Counter',
    shortName: 'Toast Bar',
    unlockCost: 90,
    baseUpgradeCost: 110,
    unlockedByDefault: false,
    recipes: ['garden_bagel', 'sprout_sandwich'],
    slot: 1,
    color: '#A9D4B1',
    capacity: 1,
    kitchenZone: 'left_prep',
  },
  {
    id: 'skillet',
    name: 'Cozy Skillet Stove',
    shortName: 'Skillet',
    unlockCost: 260,
    baseUpgradeCost: 240,
    unlockedByDefault: false,
    recipes: ['tomato_pasta', 'potato_soup'],
    slot: 2,
    color: '#ED6A62',
    capacity: 1,
    kitchenZone: 'center_oven',
  },
  {
    id: 'hearth',
    name: 'Sweet Hearth & Grill',
    shortName: 'Hearth',
    unlockCost: 580,
    baseUpgradeCost: 460,
    unlockedByDefault: false,
    recipes: ['berry_cake', 'shroom_burger'],
    slot: 3,
    color: '#ED6A62',
    capacity: 1,
    kitchenZone: 'center_oven',
  },
  {
    id: 'drink_bar',
    name: 'Milkshake & Coffee Bar',
    shortName: 'Shake Bar',
    unlockCost: 150,
    baseUpgradeCost: 145,
    unlockedByDefault: false,
    recipes: ['berry_milkshake', 'catpuccino'],
    slot: 4,
    color: '#8EC5EC',
    capacity: 2,
    isDrinkDispenser: true,
    kitchenZone: 'right_dispenser',
  },
];

export const RECIPES = {
  carrot_juice: {
    id: 'carrot_juice',
    name: 'Carrot Fizz Juice',
    emoji: '🧃',
    desc: 'Chilled sweet carrot nectar with a fizzy citrus twist.',
    stationId: 'juicer',
    cropId: 'carrot',
    tags: ['fresh', 'sweet'],
    basePrice: 24,
    cookTime: 3.4,
    xp: 12,
    unlockLevel: 1,
  },
  tomato_salad: {
    id: 'tomato_salad',
    name: 'Sunny Garden Salad',
    emoji: '🥗',
    desc: 'Crisp meadow greens tossed with sun-ripened tomatoes.',
    stationId: 'juicer',
    cropId: 'tomato',
    tags: ['fresh'],
    basePrice: 36,
    cookTime: 4.0,
    xp: 16,
    unlockLevel: 1,
  },
  garden_bagel: {
    id: 'garden_bagel',
    name: 'Toasty Honey Bagel',
    emoji: '🥯',
    desc: 'Chewy golden wheat bagel glazed with warm meadow honey.',
    stationId: 'sandwich',
    cropId: 'wheat',
    tags: ['sweet', 'hearty'],
    basePrice: 54,
    cookTime: 4.4,
    xp: 22,
    unlockLevel: 1,
  },
  sprout_sandwich: {
    id: 'sprout_sandwich',
    name: 'Sprout Club Sandwich',
    emoji: '🥪',
    desc: 'Triple-decker toasted club layered with juicy sun tomatoes.',
    stationId: 'sandwich',
    cropId: 'tomato',
    tags: ['fresh', 'hearty'],
    basePrice: 72,
    cookTime: 5.0,
    xp: 28,
    unlockLevel: 2,
  },
  berry_milkshake: {
    id: 'berry_milkshake',
    name: 'Creamy Cherry Shake',
    emoji: '🥤',
    desc: 'Whipped oat-cream milkshake crowned with a sweet ruby cherry.',
    stationId: 'drink_bar',
    cropId: 'wheat',
    tags: ['sweet', 'fresh'],
    basePrice: 68,
    cookTime: 3.3,
    xp: 24,
    unlockLevel: 1,
  },
  catpuccino: {
    id: 'catpuccino',
    name: 'Velvet Catpuccino',
    emoji: '☕',
    desc: 'Foamy roasted berry-cream latte with adorable kitty foam art.',
    stationId: 'drink_bar',
    cropId: 'berry',
    tags: ['sweet', 'cozy'],
    basePrice: 185,
    cookTime: 4.1,
    xp: 54,
    unlockLevel: 3,
  },
  tomato_pasta: {
    id: 'tomato_pasta',
    name: 'Creamy Tomato Pasta',
    emoji: '🍝',
    desc: 'Silky ribbon pasta simmered in rich heirloom tomato cream.',
    stationId: 'skillet',
    cropId: 'tomato',
    tags: ['hearty'],
    basePrice: 115,
    cookTime: 5.6,
    xp: 38,
    unlockLevel: 2,
  },
  potato_soup: {
    id: 'potato_soup',
    name: 'Cloud Potato Chowder',
    emoji: '🍲',
    desc: 'Velvety warm potato chowder topped with fresh garden herbs.',
    stationId: 'skillet',
    cropId: 'potato',
    tags: ['hearty', 'cozy'],
    basePrice: 145,
    cookTime: 6.2,
    xp: 46,
    unlockLevel: 2,
  },
  berry_cake: {
    id: 'berry_cake',
    name: 'Berry Cream Shortcake',
    emoji: '🍰',
    desc: 'Fluffy sponge cake crowned with whipped cream and sweet berries.',
    stationId: 'hearth',
    cropId: 'berry',
    tags: ['sweet', 'cozy'],
    basePrice: 220,
    cookTime: 6.8,
    xp: 64,
    unlockLevel: 3,
  },
  shroom_burger: {
    id: 'shroom_burger',
    name: 'Royal Shroom Burger',
    emoji: '🍔',
    desc: 'Savory glazed moon-shroom burger on a toasted brioche bun.',
    stationId: 'hearth',
    cropId: 'mushroom',
    tags: ['hearty', 'cozy'],
    basePrice: 295,
    cookTime: 7.4,
    xp: 82,
    unlockLevel: 4,
  },
};

export const RECIPE_ORDER = [
  'carrot_juice',
  'tomato_salad',
  'garden_bagel',
  'berry_milkshake',
  'sprout_sandwich',
  'tomato_pasta',
  'potato_soup',
  'catpuccino',
  'berry_cake',
  'shroom_burger',
];

export const RECIPE_MASTERY_THRESHOLDS = [4, 12, 28];

export const FLAVOR_TAGS = {
  fresh: { id: 'fresh', name: 'Garden Fresh', emoji: '🌿', color: '#82B95B' },
  hearty: { id: 'hearty', name: 'Hearty Comfort', emoji: '🍲', color: '#E09A54' },
  sweet: { id: 'sweet', name: 'Sweet Treat', emoji: '🍯', color: '#F497B6' },
  cozy: { id: 'cozy', name: 'Cozy Evening', emoji: '🕯️', color: '#9C8EAB' },
};

export function evaluateMenuSynergy(featuredRecipeIds = []) {
  const uniqueIds = Array.from(new Set(featuredRecipeIds)).filter((id) => Boolean(RECIPES[id])).slice(0, 3);
  const tagCounts = {};
  for (const id of uniqueIds) {
    for (const tag of RECIPES[id].tags || []) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  }

  const activeSynergies = [];
  let coinBonus = 0;
  let speedBonus = 0;
  let tipBonus = 0;
  let vipBonus = 0;

  if (uniqueIds.length === 3) {
    coinBonus += 0.12;
    activeSynergies.push({
      id: 'tasting_trio',
      emoji: '🍽️',
      name: "Chef's Tasting Trio",
      desc: '+12% All Dish Coins',
    });
  }

  if ((tagCounts.fresh || 0) >= 3) {
    coinBonus += 0.32;
    speedBonus += 0.15;
    activeSynergies.push({ id: 'fresh_3', emoji: '🌿', name: 'Garden Fresh III', desc: '+32% Coins & +15% Cook Speed' });
  } else if ((tagCounts.fresh || 0) >= 2) {
    coinBonus += 0.18;
    activeSynergies.push({ id: 'fresh_2', emoji: '🌿', name: 'Garden Fresh II', desc: '+18% Dish Coins' });
  }

  if ((tagCounts.hearty || 0) >= 3) {
    coinBonus += 0.36;
    tipBonus += 0.2;
    activeSynergies.push({ id: 'hearty_3', emoji: '🍲', name: 'Hearty Comfort III', desc: '+36% Coins & +20% Tips' });
  } else if ((tagCounts.hearty || 0) >= 2) {
    coinBonus += 0.2;
    activeSynergies.push({ id: 'hearty_2', emoji: '🍲', name: 'Hearty Comfort II', desc: '+20% Dish Coins' });
  }

  if ((tagCounts.sweet || 0) >= 3) {
    coinBonus += 0.25;
    tipBonus += 0.35;
    activeSynergies.push({ id: 'sweet_3', emoji: '🍯', name: 'Sweet Treat III', desc: '+25% Coins & +35% Tips' });
  } else if ((tagCounts.sweet || 0) >= 2) {
    coinBonus += 0.12;
    tipBonus += 0.18;
    activeSynergies.push({ id: 'sweet_2', emoji: '🍯', name: 'Sweet Treat II', desc: '+12% Coins & +18% Tips' });
  }

  if ((tagCounts.cozy || 0) >= 3) {
    coinBonus += 0.42;
    vipBonus += 0.12;
    activeSynergies.push({ id: 'cozy_3', emoji: '🕯️', name: 'Cozy Evening III', desc: '+42% Coins & +12% VIP Chance' });
  } else if ((tagCounts.cozy || 0) >= 2) {
    coinBonus += 0.22;
    vipBonus += 0.06;
    activeSynergies.push({ id: 'cozy_2', emoji: '🕯️', name: 'Cozy Evening II', desc: '+22% Coins & +6% VIP Chance' });
  }

  return {
    featuredIds: uniqueIds,
    activeSynergies,
    coinBonus,
    speedBonus,
    tipBonus,
    vipBonus,
  };
}

export const CAT_BREEDS = [
  {
    id: 'calico',
    name: 'Mochi',
    title: 'Sunny Napper',
    bio: 'Naps in warm sunbeams and purrs whenever fresh carrots crunch.',
    postcardTitle: 'Postcard from the Windowsill',
    postcardNote: '"Dear Bistro Friend, your Carrot Fizz tastes like a warm afternoon nap! Saved you a dandelion. — Mochi"',
    favRecipe: 'carrot_juice',
    milestoneVisits: 3,
    gemReward: 3,
    body: '#FFF7EC',
    ear: '#F3A669',
    patch: '#B57352',
    belly: '#FFFFFF',
    cheek: '#F9B4B4',
  },
  {
    id: 'tuxedo',
    name: 'Bento',
    title: 'Dapper Regular',
    bio: 'Wears a natural tuxedo and never misses morning bagel hour.',
    postcardTitle: 'Morning Commute Note',
    postcardNote: '"My whiskers twitch with joy every time I smell toasted honey bagels. Best bistro on the avenue! — Bento"',
    favRecipe: 'garden_bagel',
    milestoneVisits: 3,
    gemReward: 3,
    body: '#5D565C',
    ear: '#484247',
    patch: '#484247',
    belly: '#FFF8F0',
    cheek: '#F5A9B8',
  },
  {
    id: 'tabby',
    name: 'Marmalade',
    title: 'Meadow Explorer',
    bio: 'Chases butterflies across Sprout Meadow right before lunch.',
    postcardTitle: 'Pressed Clover Card',
    postcardNote: '"Found a four-leaf clover near Bed #2! Sharing half my luck with your kitchen today. — Marmalade"',
    favRecipe: 'tomato_salad',
    milestoneVisits: 3,
    gemReward: 3,
    body: '#F4BA7A',
    ear: '#E09A54',
    patch: '#D58441',
    belly: '#FFF1DC',
    cheek: '#F7A69E',
  },
  {
    id: 'persian',
    name: 'Cloud',
    title: 'Fluffy Daydreamer',
    bio: 'So fluffy she looks like a tiny cumulus cloud floating to her seat.',
    postcardTitle: 'Cloud-Shaped Doodle',
    postcardNote: '"Your potato chowder is almost as soft as my tail. Please never take it off the menu! — Cloud"',
    favRecipe: 'potato_soup',
    milestoneVisits: 4,
    gemReward: 4,
    body: '#FFFFFF',
    ear: '#F6E5DD',
    patch: '#EFE2DA',
    belly: '#FFFFFF',
    cheek: '#FAC0C6',
  },
  {
    id: 'lavender',
    name: 'Taro',
    title: 'Cozy Poet',
    bio: 'Doodles tiny haikus on gingham napkins while slurping pasta.',
    postcardTitle: 'Napkin Haiku #14',
    postcardNote: '"Warm bowl in soft light / Little paws knead gentle dough / Home smells like fresh sprouts. — Taro"',
    favRecipe: 'tomato_pasta',
    milestoneVisits: 4,
    gemReward: 4,
    body: '#B9ADC5',
    ear: '#9C8EAB',
    patch: '#9F91AE',
    belly: '#EFEAF5',
    cheek: '#F4AEBE',
  },
  {
    id: 'siamese',
    name: 'Latte',
    title: 'Gentle Connoisseur',
    bio: 'Sniffs out organic farm-fresh sprouts from three blocks away.',
    postcardTitle: 'Bistro Tasting Ledger',
    postcardNote: '"Crispness: 10/10. Cozy ambiance: 11/10. You can taste the meadow morning in every bite. — Latte"',
    favRecipe: 'sprout_sandwich',
    milestoneVisits: 4,
    gemReward: 4,
    body: '#F4E5D2',
    ear: '#7B5E51',
    patch: '#967768',
    belly: '#FFF9F0',
    cheek: '#F7B4B0',
  },
  {
    id: 'sakura',
    name: 'Sakura',
    title: 'Blossom Painter',
    bio: 'Paints watercolor flowers and adores sweet berry shortcake.',
    postcardTitle: 'Watercolor Sketch',
    postcardNote: '"Painted your archway during golden hour! Thank you for always making this bistro feel like spring. — Sakura"',
    favRecipe: 'berry_cake',
    milestoneVisits: 4,
    gemReward: 4,
    body: '#FFEAF0',
    ear: '#F497B6',
    patch: '#F7B9CE',
    belly: '#FFF9FC',
    cheek: '#FF85A9',
  },
  {
    id: 'gray_striped',
    name: 'Pebble',
    title: 'Milkshake Fanatic',
    bio: 'Always first through the wooden archway whenever cold shakes are swirling.',
    postcardTitle: 'Striped Coaster Sketch',
    postcardNote: '"Two cherry shakes and a cozy chair by the archway — pure purrfection! — Pebble"',
    favRecipe: 'berry_milkshake',
    milestoneVisits: 3,
    gemReward: 3,
    body: '#B7C0C8',
    ear: '#8D98A3',
    patch: '#84909B',
    belly: '#F4F6F8',
    cheek: '#F5B5BC',
    striped: true,
  },
  {
    id: 'brown_tabby',
    name: 'Chestnut',
    title: 'Terrace Regular',
    bio: 'Loves sipping warm catpuccinos on the sunlit wooden terrace.',
    postcardTitle: 'Pressed Leaf Postcard',
    postcardNote: '"The wooden terrace breeze and foam art here beat every café in town! — Chestnut"',
    favRecipe: 'catpuccino',
    milestoneVisits: 4,
    gemReward: 4,
    body: '#B98C6D',
    ear: '#8E6449',
    patch: '#8A5E42',
    belly: '#F5E4D3',
    cheek: '#F2A9A0',
    striped: true,
  },
  {
    id: 'chef_truffle',
    name: 'Sir Truffle',
    title: 'VIP Gourmet Critic',
    bio: 'Travels by train to award stars and sparkling gems to cozy bistros.',
    postcardTitle: 'Golden Whisker Review',
    postcardNote: '"Magnificent! A humble farm-to-bistro gem with unmistakable heart. Five Golden Paws! — Sir Truffle"',
    favRecipe: 'potato_soup',
    milestoneVisits: 2,
    gemReward: 5,
    body: '#8B7063',
    ear: '#5D483F',
    patch: '#A88A7B',
    belly: '#FAF0E6',
    cheek: '#F4A49C',
    isVip: true,
  },
  {
    id: 'lion_vip',
    name: 'King Leo',
    title: 'VIP Royal Foodie',
    bio: 'Generous lion-mane kitty who tips extravagantly for hearty feasts!',
    postcardTitle: 'Royal Decree of Coziness',
    postcardNote: '"By royal paw, Whisker & Sprout is hereby proclaimed the coziest dining hall in the kingdom! — King Leo"',
    favRecipe: 'shroom_burger',
    milestoneVisits: 2,
    gemReward: 6,
    body: '#F8D488',
    ear: '#D98245',
    patch: '#D47B3E',
    belly: '#FFF6DE',
    cheek: '#F8A196',
    isVip: true,
  },
];

export const HATS = [
  { id: 'none', name: 'Natural Whiskers', costGems: 0, bonusText: 'Cozy classic look', coinBonus: 0, emoji: '🐱' },
  { id: 'straw', name: 'Sunny Straw Hat', costGems: 0, bonusText: '+8% Farm Growth', growthBonus: 0.08, coinBonus: 0, emoji: '👒' },
  { id: 'toque', name: 'Puffy Chef Toque', costGems: 8, bonusText: '+12% Dish Value', coinBonus: 0.12, emoji: '👨‍🍳' },
  { id: 'frog', name: 'Happy Frog Cap', costGems: 14, bonusText: '+15% Sprout Speed & +5% Coins', growthBonus: 0.15, coinBonus: 0.05, emoji: '🐸' },
  { id: 'bee', name: 'Bumble Sprout Hood', costGems: 18, bonusText: '+18% Sprout Speed & +10% Coins', growthBonus: 0.18, coinBonus: 0.10, emoji: '🐝' },
  { id: 'berry', name: 'Berry Beret', costGems: 22, bonusText: '+22% Dish Value', coinBonus: 0.22, emoji: '🍓' },
  { id: 'lion', name: 'Fluffy Lion Hood', costGems: 32, bonusText: '+32% All Dish & VIP Tips', coinBonus: 0.32, emoji: '🦁' },
  { id: 'crown', name: 'Golden Whisker Crown', costGems: 48, bonusText: '+45% Coins & +15% Growth!', coinBonus: 0.45, growthBonus: 0.15, emoji: '👑' },
];

export const BED_UNLOCK_COSTS = [0, 0, 75, 180, 360, 680, 1200, 2100, 3600];

export const TABLE_UNLOCK_COSTS = [0, 0, 110, 260, 520, 920];

export const HELPER_UPGRADES = {
  tip_jar: {
    id: 'tip_jar',
    name: 'Honey-Paw Tip Jar',
    role: 'Collects guest & offline tips faster with higher cap',
    baseCost: 70,
    maxLevel: 6,
  },
  pip: {
    id: 'pip',
    name: 'Pip the Straw-Hat Turnip',
    role: 'Auto-waters & harvests Sprout Meadow',
    baseCost: 85,
    maxLevel: 6,
  },
  waiter: {
    id: 'waiter',
    name: 'Extra Waiter Kitty',
    role: 'Carries more dishes & zips faster!',
    baseCost: 130,
    maxLevel: 4,
  },
  mochi_sprout: {
    id: 'mochi_sprout',
    name: 'Leafy Radish Buddy',
    role: 'Auto-replants & boosts crop yield (+1 crop at Lv.2)',
    baseCost: 190,
    maxLevel: 6,
  },
};

export const AMBIANCE_MODES = [
  { id: 'day', label: 'Sunny Day', icon: '☀️' },
  { id: 'sunset', label: 'Golden Hour', icon: '🌅' },
  { id: 'night', label: 'Starry Night', icon: '🌙' },
];

export const DECOR_ITEMS = [
  {
    id: 'woven_rug',
    scene: 'bistro',
    name: 'Peach Gingham Rug',
    emoji: '🧶',
    costCoins: 120,
    bonusText: '+10% All Dish Coins',
    coinBonus: 0.1,
  },
  {
    id: 'fairy_lights',
    scene: 'bistro',
    name: 'Warm Fairy Lights',
    emoji: '✨',
    costCoins: 220,
    bonusText: '+18% Honey-Paw Tip Rate',
    tipBonus: 0.18,
  },
  {
    id: 'potted_monstera',
    scene: 'bistro',
    name: 'Sunlit Monstera Corner',
    emoji: '🪴',
    costCoins: 340,
    bonusText: '+14% Kitchen Cook Speed',
    speedBonus: 0.14,
  },
  {
    id: 'vinyl_player',
    scene: 'bistro',
    name: 'Lo-Fi Vinyl Corner',
    emoji: '📻',
    costCoins: 520,
    bonusText: '+18% Coins & +5% VIP Chance',
    coinBonus: 0.18,
    vipBonus: 0.05,
  },
  {
    id: 'garden_fountain',
    scene: 'meadow',
    name: 'Froggy Birdbath',
    emoji: '⛲',
    costCoins: 280,
    bonusText: '+20% Sprout Meadow Growth',
    growthBonus: 0.2,
  },
  {
    id: 'flower_arch',
    scene: 'meadow',
    name: 'Blossom Meadow Arch',
    emoji: '🌸',
    costCoins: 460,
    bonusText: '+15% Growth & +8% Golden Sprouts',
    growthBonus: 0.15,
    goldenChanceBonus: 0.08,
  },
];

export const SEASONS = [
  {
    id: 'spring',
    name: 'Spring Blossom',
    icon: '🌸',
    accent: '#FFB7D5',
    bonusText: '+10% Sprout Meadow Growth',
    growthBonus: 0.1,
  },
  {
    id: 'summer',
    name: 'Summer Sun',
    icon: '🌻',
    accent: '#FFE066',
    bonusText: '+10% All Dish Coins',
    coinBonus: 0.1,
  },
  {
    id: 'autumn',
    name: 'Autumn Maple',
    icon: '🍁',
    accent: '#F2934B',
    bonusText: '+15% Tips & Crate Rewards',
    tipBonus: 0.15,
  },
  {
    id: 'winter',
    name: 'Winter Cocoa',
    icon: '❄️',
    accent: '#B5E2FA',
    bonusText: '+15% Cozy Flow & VIP Tips',
    vipBonus: 0.05,
    flowBonus: 0.15,
  },
];

export const PRESTIGE_PERKS = [
  {
    id: 'head_start',
    name: 'Grand Opening Nest Egg',
    emoji: '🥚',
    desc: 'Start each season with +120 extra Paw Coins per level.',
    baseCost: 1,
    maxLevel: 5,
  },
  {
    id: 'golden_touch',
    name: 'Golden Whisker Aura',
    emoji: '🌟',
    desc: 'Permanent +20% all coins earned per level.',
    baseCost: 1,
    maxLevel: 5,
  },
  {
    id: 'sprout_blessing',
    name: 'Ancestral Soil',
    emoji: '🌱',
    desc: 'Permanent +18% Meadow crop growth speed per level.',
    baseCost: 1,
    maxLevel: 5,
  },
  {
    id: 'vip_magnet',
    name: 'Gourmet Reputation',
    emoji: '👑',
    desc: '+6% VIP guest chance & +15% VIP Craving bonus per level.',
    baseCost: 2,
    maxLevel: 4,
  },
  {
    id: 'offline_mastery',
    name: 'Cozy Night Shift',
    emoji: '🌙',
    desc: '+25% offline earnings & +2h max offline cap per level.',
    baseCost: 2,
    maxLevel: 4,
  },
];

export const QUEST_TEMPLATES = [
  {
    type: 'harvest_crops',
    icon: '🥕',
    baseTarget: 4,
    stepTarget: 2,
    titleFn: (t) => `Harvest ${t} fresh Meadow veggies`,
    baseCoins: 45,
    baseGems: 2,
  },
  {
    type: 'serve_dishes',
    icon: '🍽️',
    baseTarget: 3,
    stepTarget: 2,
    titleFn: (t) => `Serve ${t} cozy dishes to cat guests`,
    baseCoins: 55,
    baseGems: 2,
  },
  {
    type: 'sizzle_golden',
    icon: '✨',
    baseTarget: 1,
    stepTarget: 1,
    titleFn: (t) => `Sizzle ${t} Golden Dish${t > 1 ? 'es' : ''} (tap counter 3x)`,
    baseCoins: 65,
    baseGems: 3,
  },
  {
    type: 'water_plots',
    icon: '💧',
    baseTarget: 4,
    stepTarget: 2,
    titleFn: (t) => `Water ${t} growing Meadow plots`,
    baseCoins: 40,
    baseGems: 2,
  },
  {
    type: 'pet_friends',
    icon: '💕',
    baseTarget: 3,
    stepTarget: 1,
    titleFn: (t) => `Pet or cheer ${t} kitties & sprout buddies`,
    baseCoins: 48,
    baseGems: 2,
  },
  {
    type: 'collect_tips',
    icon: '🍯',
    baseTarget: 1,
    stepTarget: 1,
    titleFn: (t) => `Collect coins from the Honey-Paw Tip Jar ${t}x`,
    baseCoins: 50,
    baseGems: 2,
  },
];

export function getStationMilestoneInfo(level = 1) {
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  let activeMult = 1;
  let prevTarget = 1;
  let nextMilestone = null;
  let achievedCount = 0;
  for (const m of STATION_MILESTONES) {
    if (lv >= m.level) {
      activeMult = m.mult;
      prevTarget = m.level;
      achievedCount += 1;
    } else if (!nextMilestone) {
      nextMilestone = m;
    }
  }
  const progress = nextMilestone
    ? Math.max(0, Math.min(1, (lv - prevTarget) / Math.max(1, nextMilestone.level - prevTarget)))
    : 1;
  return {
    level: lv,
    activeMult,
    achievedCount,
    prevTarget,
    nextMilestone,
    progress,
    isMax: lv >= STATION_MAX_LEVEL,
  };
}

export function getRecipeMasteryStars(servedCount = 0) {
  let stars = 0;
  for (const t of RECIPE_MASTERY_THRESHOLDS) {
    if (servedCount >= t) stars += 1;
  }
  return stars; // 0..3
}

export function xpForLevel(level) {
  return Math.floor(80 * Math.pow(1.42, level - 1));
}

function getAlphaSuffix(tierIndex) {
  let idx = tierIndex;
  let suffix = '';
  do {
    suffix = String.fromCharCode(97 + (idx % 26)) + suffix;
    idx = Math.floor(idx / 26) - 1;
  } while (idx >= 0);
  return suffix;
}

export function formatNumber(n) {
  const raw = Number(n);
  if (!Number.isFinite(raw) || raw <= 0) return '0';
  const value = Math.floor(raw);
  if (value < 1000) return String(value);

  const tier = Math.floor(Math.log10(value) / 3) - 1;
  const divisor = Math.pow(1000, tier + 1);
  let scaled = value / divisor;
  let finalTier = tier;

  // Guard against rounding up to 1000.00 -> promote to next suffix tier
  if (scaled >= 999.995) {
    scaled /= 1000;
    finalTier += 1;
  }

  const suffix = getAlphaSuffix(finalTier);
  if (scaled < 10) {
    return `${scaled.toFixed(2)}${suffix}`;
  }
  if (scaled < 100) {
    return `${scaled.toFixed(1)}${suffix}`;
  }
  const fixed = scaled.toFixed(2).replace(/\.?0+$/, '');
  return `${fixed}${suffix}`;
}
