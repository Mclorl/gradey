using System.Text.Json;
using System.Text.Json.Serialization;

namespace Gradey.Services;

/// <summary>How the browser and the server write JSON to each other: camelCase, with enums as names.</summary>
public static class GradeyJson
{
    public static readonly JsonConverter Enums = new JsonStringEnumConverter(JsonNamingPolicy.CamelCase);

    /// <summary>For JSON inside a page. Escapes markup, so saved text can't close the script tag it is in.</summary>
    public static readonly JsonSerializerOptions InPage = new(JsonSerializerDefaults.Web) { Converters = { Enums } };
}
