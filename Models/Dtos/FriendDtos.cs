namespace Gradey.Models.Dtos;

/// <summary>What other signed-in students may see. Never add an email, grade or task here.</summary>
public record StudentCardDto(
    string Id,
    string Username,
    string DisplayName,
    string? ClassId,
    AvatarDto Avatar,
    int Level,
    int Exp,
    int WeeklyExp,
    int Streak,
    DateTime LastActiveAt);

public record FriendCircleDto(
    IReadOnlyList<StudentCardDto> Friends,
    IReadOnlyList<StudentCardDto> Incoming,
    IReadOnlyList<StudentCardDto> Outgoing);
