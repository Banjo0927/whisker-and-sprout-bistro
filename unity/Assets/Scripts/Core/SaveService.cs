using System;
using System.IO;
using System.Threading.Tasks;
using UnityEngine;

namespace WhiskerSprout.Core
{
    /// <summary>
    /// Abstraction for persisting BistroSaveData locally and syncing with
    /// Apple Game Center (iCloud), Google Play Games Services, or Firebase Firestore.
    /// </summary>
    public interface ISaveBackend
    {
        Task<bool> SaveAsync(string json);
        Task<string> LoadAsync();
    }

    /// <summary>
    /// Atomic local JSON persistence stored in Application.persistentDataPath.
    /// Works offline on iOS, Android, macOS, Windows, and Linux with zero setup.
    /// </summary>
    public sealed class LocalJsonSaveBackend : ISaveBackend
    {
        private readonly string _filePath;
        private readonly string _tempPath;

        public LocalJsonSaveBackend(string fileName = "whisker_sprout_save_v3.json")
        {
            _filePath = Path.Combine(Application.persistentDataPath, fileName);
            _tempPath = _filePath + ".tmp";
        }

        public Task<bool> SaveAsync(string json)
        {
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(_filePath) ?? Application.persistentDataPath);
                File.WriteAllText(_tempPath, json);
                if (File.Exists(_filePath)) File.Delete(_filePath);
                File.Move(_tempPath, _filePath);
                return Task.FromResult(true);
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[SaveService] Local save failed: {ex.Message}");
                return Task.FromResult(false);
            }
        }

        public Task<string> LoadAsync()
        {
            try
            {
                if (!File.Exists(_filePath)) return Task.FromResult<string>(null);
                return Task.FromResult(File.ReadAllText(_filePath));
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[SaveService] Local load failed: {ex.Message}");
                return Task.FromResult<string>(null);
            }
        }
    }

    /// <summary>
    /// Coordinates local + optional cloud saves (last-write-wins by savedAtUnixMs).
    /// Plug in an Apple Game Center / Google Play Games / Firebase ISaveBackend when shipping.
    /// </summary>
    public sealed class SaveService
    {
        private readonly ISaveBackend _local;
        private readonly ISaveBackend _cloud;

        public SaveService(ISaveBackend local = null, ISaveBackend cloud = null)
        {
            _local = local ?? new LocalJsonSaveBackend();
            _cloud = cloud;
        }

        public async Task SaveAsync(BistroSaveData data)
        {
            if (data == null) return;
            data.savedAtUnixMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            string json = JsonUtility.ToJson(data);
            await _local.SaveAsync(json);
            if (_cloud != null)
            {
                await _cloud.SaveAsync(json);
            }
        }

        public async Task<BistroSaveData> LoadBestAsync()
        {
            string localJson = await _local.LoadAsync();
            string cloudJson = _cloud != null ? await _cloud.LoadAsync() : null;

            BistroSaveData localData = TryParse(localJson);
            BistroSaveData cloudData = TryParse(cloudJson);

            if (localData == null) return cloudData;
            if (cloudData == null) return localData;

            return cloudData.savedAtUnixMs > localData.savedAtUnixMs ? cloudData : localData;
        }

        private static BistroSaveData TryParse(string json)
        {
            if (string.IsNullOrWhiteSpace(json)) return null;
            try
            {
                return JsonUtility.FromJson<BistroSaveData>(json);
            }
            catch
            {
                return null;
            }
        }
    }
}
