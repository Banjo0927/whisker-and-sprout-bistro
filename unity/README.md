# Whisker & Sprout: Cozy Farm Bistro — Unity 6 LTS Mobile Scaffold

This folder is a clean, ready-to-open **Unity 6 LTS** (`6000.0.46f1+` / `6000.3 LTS`) mobile project scaffold targeting **iOS & Android App Stores**, ported directly from the playable web prototype in `../public/`.

## Included Architecture
- **`Packages/manifest.json`**: Pre-configured with **URP 2D**, **2D Animation (Sprite Skinning)**, **2D PSD Importer**, **uGUI + TextMeshPro**, and **Input System**.
- **`Assets/Scripts/Data/GameCatalog.cs`**: Complete C# data catalog (6 Crops, 4 Stations, 8 Recipes + Flavor Tag Synergies, 9 Cat Breeds + signed Postcards, 8 Hats, 6 Visible Decor items, 4 Seasons, 5 Golden Acorn Perks).
- **`Assets/Scripts/Core/BistroGameEngine.cs`**: Pure C# simulation engine (Cozy Flow streak, VIP Cravings, Decor bonuses, Featured Menu Auto-Best, Seasonal Grand Opening Prestige, Fair Offline Catch-up, v3 JSON Save/Load).
- **`Assets/Scripts/Core/SaveService.cs`**: Atomic local JSON persistence + `ISaveBackend` interface ready for **Apple Game Center (iCloud)**, **Google Play Games Services**, or **Firebase Firestore**.
- **`Assets/Scripts/Animation/CozyJuiceAnimator.cs`**: Zero-dependency procedural squash-and-stretch + idle breathing layered cleanly on top of Unity 2D Animation rigs.
- **`Assets/Scripts/UI/SafeAreaFitter.cs` & `BistroHudController.cs`**: Portrait mobile safe-area layout (iPhone Dynamic Island / Android cutouts) + uGUI/TMP HUD controller.

## Quick Start in Unity Hub
1. Install **Unity 6 LTS** (`6000.0.46f1` or newer, with **Android Build Support** + **iOS Build Support** modules).
2. In Unity Hub, click **Add → Add project from disk** and select this `unity/` folder.
3. *(Optional, Recommended)* Install **PrimeTween** (free on the Unity Asset Store) for silky slide-up drawer springs and coin fly-up curves.
4. Create a 2D URP Scene (`Assets/Scenes/MainBistro.unity`), add a Portrait Canvas (`1080x1920`, Scale With Screen Size), attach `SafeAreaFitter` to the root HUD panel, and attach `BistroHudController` to your `GameManager` GameObject.
5. Import your layered `.psb` cat & sprout buddy illustrations — Unity's **2D PSD Importer** & **2D Animation** package will automatically split layers for bone rigging, and you can attach `CozyJuiceAnimator` to any sprite or UI button for instant tactile bounce.

## iOS & Android Store Export Settings (2026–2027)
- **Android**: Scripting Backend = **IL2CPP**, Target Architecture = **ARM64 (`arm64-v8a`)**, Target API Level = **API 36 (Android 16)**, Texture Compression = **ASTC**, Export = **AAB** (16 KB memory page alignment is built into Unity `6000.0.38f1+`).
- **iOS**: Graphics API = **Metal**, Orientation = **Portrait**, export to **Xcode** on macOS (or Unity Cloud Build) to sign and submit to TestFlight / App Store Connect.
