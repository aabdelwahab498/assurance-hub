using Asap.Application.Abstractions;
using Asap.Modules.Identity.Contracts;
using Asap.Modules.Identity.Domain;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Application.Commands;

/// <summary>Updates the profile of a user. Only the display name is mutable in Volume 3.1.</summary>
public sealed record UpdateUserProfileCommand(Guid UserId, string DisplayName) : ICommand<UserDto>;

internal sealed class UpdateUserProfileHandler(IUserStore users, IUnitOfWork unitOfWork, IClock clock)
    : ICommandHandler<UpdateUserProfileCommand, UserDto>
{
    public async Task<Result<UserDto>> HandleAsync(
        UpdateUserProfileCommand command,
        CancellationToken cancellationToken = default)
    {
        var user = await users.FindByIdAsync(command.UserId, cancellationToken).ConfigureAwait(false);
        if (user is null)
        {
            return IdentityErrors.UserNotFound(command.UserId);
        }

        var updated = user.UpdateProfile(command.DisplayName, clock.UtcNow);
        if (updated.IsFailure)
        {
            return updated.Error!;
        }

        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return user.ToDto();
    }
}
