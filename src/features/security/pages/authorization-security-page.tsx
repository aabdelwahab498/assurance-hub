import { DomainSecurityPage } from "./domain-security-page";

export function AuthorizationSecurityPage() {
  return (
    <DomainSecurityPage
      domain="authorization"
      title="Authorization Security"
      description="Broken access control, privilege escalation and IDOR findings across every protected resource."
    />
  );
}
