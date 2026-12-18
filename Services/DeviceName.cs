using System.Net;

namespace Gradey.Services;

/// <summary>Describes a signed-in browser in words a student recognizes, such as "Chrome on Windows".</summary>
public static class DeviceName
{
    // Order matters: Edge and Opera also call themselves Chrome, and Chrome also calls itself Safari.
    private static readonly (string Sign, string Name)[] Browsers =
        [("Edg", "Edge"), ("OPR/", "Opera"), ("Firefox/", "Firefox"), ("Chrome/", "Chrome"), ("CriOS/", "Chrome"), ("Safari/", "Safari")];

    // Phones come first: Android also says Linux, and an iPhone also says Mac OS X.
    private static readonly (string Sign, string Name)[] Systems =
        [("iPhone", "iPhone"), ("iPad", "iPad"), ("Android", "Android"), ("Windows", "Windows"), ("Mac OS X", "macOS"), ("CrOS", "ChromeOS"), ("Linux", "Linux")];

    public static string From(string? userAgent)
    {
        var browser = Find(Browsers, userAgent);
        var system = Find(Systems, userAgent);
        return (browser, system) switch
        {
            (null, _) => "Unknown browser",
            (_, null) => browser,
            _ => $"{browser} on {system}",
        };
    }

    /// <summary>The address to show for a session. Servers often see an IPv4 address wrapped in IPv6.</summary>
    public static string? Address(IPAddress? address) => address switch
    {
        null => null,
        _ when IPAddress.IsLoopback(address) => IPAddress.Loopback.ToString(),
        { IsIPv4MappedToIPv6: true } => address.MapToIPv4().ToString(),
        _ => address.ToString(),
    };

    private static string? Find((string Sign, string Name)[] known, string? userAgent) =>
        userAgent is null ? null : known.FirstOrDefault(k => userAgent.Contains(k.Sign, StringComparison.Ordinal)).Name;
}
