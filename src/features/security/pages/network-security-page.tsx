import { DomainSecurityPage } from "./domain-security-page";

export function NetworkSecurityPage() {
  return (
    <DomainSecurityPage
      domain="network"
      title="Network Security"
      description="Open ports, insecure protocols, segmentation and perimeter exposure findings across every network zone."
    />
  );
}
