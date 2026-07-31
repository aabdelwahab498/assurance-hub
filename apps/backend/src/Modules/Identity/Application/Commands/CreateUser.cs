using Asap.Application.Abstractions;
using Asap.Modules.Identity.Contracts;
using Asap.Modules.Identity.Domain;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Application.Commands;

/// <summary>
/// Provisions a user. No public endpoint issues this command in Volume 3.1: self-service signup and
/// operator invitation are separate product decisions that belong to later volumes.
/// </summary>
public sealed record CreateUserCommand(string Email, string DisplayName, string Password, bool Activate = true)
    : ICommand<UserDto>;

internal sealed class CreateUserHandler(
    IUserStore users,
    IPasswordHasher passwordHasher,
    IUnitOfWork unitOfWork,
    IClock clock)
    : ICommandHandler<CreateUserCommand, UserDto>
{
    public async Task<Result<UserDto>> HandleAsync(CreateUserCommand command, CancellationToken cancellationToken = default)
    {
        var email = EmailAddress.Create(command.Email);
        if (email.IsFailure)
        {
            return email.Error!;
        }

        if (await users.EmailExistsAsync(email.Value.Value, cancellationToken).ConfigureAwait(false))
        {
            return IdentityErrors.EmailAlreadyRegistered();
        }

        var now = clock.UtcNow;
        var created = User.Create(
            email.Value,
            command.DisplayName,
            passwordHasher.Hash(command.Password),
            now,
            command.Activate ? UserStatus.Active : UserStatus.Pending);

        if (created.IsFailure)
        {
            return created.Error!;
        }

        await users.AddAsync(created.Value, cancellationToken).ConfigureAwait(false);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);

        return created.Value.ToDto();
    }
}
