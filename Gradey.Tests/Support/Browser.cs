using System.Net.Http.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace Gradey.Tests.Support;

/// <summary>Sends requests like the Gradey page does: cookies, JSON and the antiforgery token.</summary>
public sealed partial class Browser(HttpClient http)
{
    public const string Password = "secret123";
    public const string Firefox = "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0";
    public const string Phone = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36";

    private string _token = string.Empty;

    public async Task OpenLoginPageAsync() => _token = TokenPattern().Match(await http.GetStringAsync("/Auth/Login")).Groups[1].Value;

    public Task<HttpResponseMessage> LoginAsync(string login, string password = Password) =>
        SendAsync(HttpMethod.Post, "/api/auth/login", new { email = login, password });

    public Task<HttpResponseMessage> GetAsync(string url) => http.GetAsync(url);

    public async Task<JsonNode> GetJsonAsync(string url)
    {
        var response = await http.GetAsync(url);
        response.EnsureSuccessStatusCode();
        return JsonNode.Parse(await response.Content.ReadAsStringAsync())!;
    }

    public async Task<HttpResponseMessage> SendAsync(HttpMethod method, string url, object? body = null, bool withToken = true)
    {
        using var request = new HttpRequestMessage(method, url);
        if (body is not null) request.Content = JsonContent.Create(body);
        if (withToken) request.Headers.Add("X-CSRF-TOKEN", _token);
        var response = await http.SendAsync(request);

        // Signing in or out changes who the token is for, so the answer brings a new one.
        if (response.Content.Headers.ContentType?.MediaType == "application/json")
        {
            await response.Content.LoadIntoBufferAsync();
            var json = JsonNode.Parse(await response.Content.ReadAsStringAsync());
            if (json is JsonObject answer && answer["csrfToken"] is { } token) _token = token.GetValue<string>();
        }
        return response;
    }

    [GeneratedRegex("name=\"csrf-token\" content=\"([^\"]+)\"")]
    private static partial Regex TokenPattern();
}
