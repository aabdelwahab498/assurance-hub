import { DomainSecurityPage } from "./domain-security-page";

export function AuthenticationSecurityPage() {
  return (
    <DomainSecurityPage
      domain="authentication"
      title="Authentication Security"
      description="Credential handling, MFA enforcement, session and token issuance weaknesses across every login surface."
    />
  );
}
