using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore.Storage;

namespace Gradey.Services;

public static class DatabaseErrors
{
    public const string Message = "Gradey can't reach its database right now. Please try again in a moment.";

    /// <summary>Whether the database could not be reached, as opposed to refusing a change.</summary>
    public static bool IsUnavailable(Exception? exception) => exception switch
    {
        null => false,
        RetryLimitExceededException or TimeoutException => true,
        SqlException sql => sql.Number is -2 or -1 or 0 or 2 or 53 or 233 or 4060 or 10053 or 10054 or 10060 or 10061 or 18456,
        _ => IsUnavailable(exception.InnerException),
    };
}
