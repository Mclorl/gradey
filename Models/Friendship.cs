namespace Gradey.Models;

/// <summary>A friend request, and the friendship it becomes once the other student accepts.</summary>
public class Friendship
{
    public int Id { get; set; }

    public int RequesterId { get; set; }
    public User? Requester { get; set; }

    public int AddresseeId { get; set; }
    public User? Addressee { get; set; }

    public FriendshipStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? AcceptedAt { get; set; }
}
