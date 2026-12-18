using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

public static class ApiResults
{
    /// <summary>Answers with the first validation message.</summary>
    public static IActionResult InvalidModel(this ControllerBase controller)
    {
        // Keys that start with $ are JSON that could not be read, which no student can act on.
        var message = controller.ModelState
            .Where(entry => !entry.Key.StartsWith('$'))
            .SelectMany(entry => entry.Value!.Errors)
            .Select(error => error.ErrorMessage)
            .FirstOrDefault(text => text.Length > 0);
        return controller.BadRequest(new { message = message ?? "Please check what you entered and try again." });
    }
}
