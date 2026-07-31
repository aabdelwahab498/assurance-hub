using Asap.Application.Abstractions;
using Asap.Modules.Identity.Contracts;
using Asap.Modules.Identity.Domain;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Application.Commands;

/// <summary>Password sign-in. Opens a refresh session and issues the first token pair.</summary>
public sealed record LoginCommand(string Email, string Password, string? UserAgent = null)
    : ICommand<AuthenticationResultDto>;

internal sealed class LoginHandler(
    IUserStore users,
    ISessionStore sessions,
    IPasswordHasher passwordHasher,
    ITokenService tokens,
    IUnitOfWork unitOfWork,
    IClock clock)
    : ICommandHandler<LoginCommand, AuthenticationResultDto>
{
    public async Task<Result<AuthenticationResultDto>> HandleAsync(
        LoginCommand command,
        CancellationToken cancellationToken = default)
    {
        var email = EmailAddress.Create(command.Email);
        if (email.IsFailure)
        {
            // Never echo which half of the credential pair was wrong.
            return IdentityErrors.InvalidCredentials();
        }

        var user = await users.FindByEmailAsync(email.Value.Value, cancellationToken).ConfigureAwait(false);
        if (user is null || !passwordHasher.Verify(command.Password, user.PasswordHash))
        {
            return IdentityErrors.InvalidCredentials();
        }

        var canAuthenticate = user.EnsureCanAuthenticate();
        if (canAuthenticate.IsFailure)
        {
            return canAuthenticate.Error!;
        }

        var now = clock.UtcNow;
        var refreshToken = tokens.CreateRefreshToken();
        var session = UserSession.Issue(
            user.Id,
            tokens.HashRefreshToken(refreshToken),
            now,
            tokens.RefreshTokenLifetime,
            command.UserAgent);

        if (session.IsFailure)
        {
            return session.Error!;
        }

        var login = user.RecordLogin(now);
        if (login.IsFailure)
        {
            return login.Error!;
        }

        await sessions.AddAsync(session.Value, cancellationToken).ConfigureAwait(false);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);

        var access = tokens.IssueAccessToken(user);
        return new AuthenticationResultDto(
            user.ToDto(),
            session.Value.Id,
            new TokenPairDto(access.Value, access.ExpiresAt, refreshToken, session.Value.ExpiresAt));
    }
}
