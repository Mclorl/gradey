using System.Text.Json;
using System.Text.Json.Serialization;

namespace Gradey.Services;

public class ViteManifestEntry
{
    [JsonPropertyName("file")]
    public string File { get; set; } = string.Empty;

    [JsonPropertyName("css")]
    public List<string>? Css { get; set; }

    [JsonPropertyName("isEntry")]
    public bool IsEntry { get; set; }
}

public class ViteAssetService
{
    private readonly IWebHostEnvironment _env;
    private readonly IConfiguration _config;
    private Dictionary<string, ViteManifestEntry>? _cachedManifest;

    public ViteAssetService(IWebHostEnvironment env, IConfiguration config)
    {
        _env = env;
        _config = config;
    }

    public bool UseDevServer => _config.GetValue<bool>("Vite:UseDevServer");
    public string DevServerUrl => (_config.GetValue<string>("Vite:DevServerUrl") ?? "http://localhost:5173").TrimEnd('/');

    public ViteManifestEntry? GetEntry(string entryKey = "src/main.jsx")
    {
        if (UseDevServer)
        {
            return null;
        }

        if (_cachedManifest is null || _env.IsDevelopment())
        {
            var manifestPath = Path.Combine(_env.WebRootPath, "dist", ".vite", "manifest.json");
            if (!File.Exists(manifestPath))
            {
                return null;
            }

            var json = File.ReadAllText(manifestPath);
            _cachedManifest = JsonSerializer.Deserialize<Dictionary<string, ViteManifestEntry>>(json);
        }

        if (_cachedManifest is null)
        {
            return null;
        }

        return _cachedManifest.TryGetValue(entryKey, out var entry)
            ? entry
            : _cachedManifest.Values.FirstOrDefault(e => e.IsEntry);
    }
}
