using System.Net;
using Gradey.Services;

namespace Gradey.Tests.Services;

[TestFixture]
public class DeviceNameTests
{
    [TestCase("Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0", "Firefox on Linux")]
    [TestCase("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36", "Chrome on Windows")]
    [TestCase("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0", "Edge on Windows")]
    [TestCase("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", "Safari on macOS")]
    [TestCase("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", "Safari on iPhone")]
    [TestCase("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36", "Chrome on Android")]
    [TestCase("curl/8.11", "Unknown browser")]
    [TestCase("", "Unknown browser")]
    public void From_names_the_browser_and_system(string userAgent, string expected)
    {
        // Act
        var name = DeviceName.From(userAgent);

        // Assert
        Assert.That(name, Is.EqualTo(expected));
    }

    [TestCase("::1", "127.0.0.1")]
    [TestCase("::ffff:192.168.1.20", "192.168.1.20")]
    [TestCase("203.0.113.7", "203.0.113.7")]
    [TestCase("2001:db8::5", "2001:db8::5")]
    public void Address_writes_IPv4_addresses_the_familiar_way(string address, string expected)
    {
        // Act
        var text = DeviceName.Address(IPAddress.Parse(address));

        // Assert
        Assert.That(text, Is.EqualTo(expected));
    }
}
