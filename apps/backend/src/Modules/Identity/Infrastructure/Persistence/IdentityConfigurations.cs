using Asap.Modules.Identity.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Asap.Modules.Identity.Infrastructure.Persistence;

/// <summary>
/// Mapping for the user aggregate. Discovered by the platform context through the module's
/// persistence marker, so the module owns its schema without the context knowing the type.
/// </summary>
internal sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("identity_users");
        builder.HasKey(user => user.Id);
        builder.Ignore(user => user.DomainEvents);

        builder.Property(user => user.Email).HasColumnName("email").HasMaxLength(320).IsRequired();
        builder.HasIndex(user => user.Email).IsUnique();

        builder.Property(user => user.DisplayName).HasColumnName("display_name").HasMaxLength(120).IsRequired();
        builder.Property(user => user.PasswordHash).HasColumnName("password_hash").HasMaxLength(512).IsRequired();
        builder.Property(user => user.Status).HasColumnName("status").HasConversion<string>().HasMaxLength(32);
        builder.Property(user => user.CreatedAt).HasColumnName("created_at");
        builder.Property(user => user.UpdatedAt).HasColumnName("updated_at");
        builder.Property(user => user.LastLoginAt).HasColumnName("last_login_at");
    }
}

/// <summary>Mapping for refresh sessions. The token hash is unique so lookup is a single index seek.</summary>
internal sealed class UserSessionConfiguration : IEntityTypeConfiguration<UserSession>
{
    public void Configure(EntityTypeBuilder<UserSession> builder)
    {
        builder.ToTable("identity_sessions");
        builder.HasKey(session => session.Id);
        builder.Ignore(session => session.DomainEvents);

        builder.Property(session => session.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(session => session.RefreshTokenHash)
            .HasColumnName("refresh_token_hash")
            .HasMaxLength(128)
            .IsRequired();
        builder.Property(session => session.CreatedAt).HasColumnName("created_at");
        builder.Property(session => session.ExpiresAt).HasColumnName("expires_at");
        builder.Property(session => session.RevokedAt).HasColumnName("revoked_at");
        builder.Property(session => session.UserAgent).HasColumnName("user_agent").HasMaxLength(256);

        builder.HasIndex(session => session.RefreshTokenHash).IsUnique();
        builder.HasIndex(session => session.UserId);

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(session => session.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
