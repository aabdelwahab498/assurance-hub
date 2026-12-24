import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import * as contracts from "./index";

function walkTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (entry.endsWith(".ts") && !entry.endsWith(".test.ts")) {
      results.push(full);
    }
  }
  return results;
}

describe("VulnRevealer shared contracts", () => {
  it("exposes deterministic engine and external agentic adapter identifiers without third-party brand lock-in", () => {
    expect(contracts.scan.ScanEngineKind.VulnRevealerDeterministic).toBe("vulnrevealer-deterministic");
    expect(contracts.scan.ScanEngineKind.ExternalAgenticAdapter).toBe("external-agentic-adapter");
    expect(contracts.scan.ScanExecutionMode.StaticCode).toBe("static-code");
    expect(contracts.scan.ScanExecutionMode.PassiveWebApi).toBe("passive-web-api");
    expect(contracts.scan.ScanExecutionMode.HybridSafe).toBe("hybrid-safe");
    expect(contracts.scan.ScanExecutionMode.Reverify).toBe("reverify");
    expect(contracts.scan.SandboxIsolationMode.RestrictedSubprocess).toBe("restricted-subprocess");
    expect(contracts.scan.SandboxIsolationMode.DockerSandbox).toBe("docker-sandbox");
  });

  it("supports Arabic RTL and required export formats (HTML, Markdown, JSON, SARIF, CSV)", () => {
    expect(contracts.ReportLanguage.Arabic).toBe("ar");
    expect(contracts.ReportLanguage.English).toBe("en");
    expect(contracts.ExportFormat.Html).toBe("html");
    expect(contracts.ExportFormat.Markdown).toBe("markdown");
    expect(contracts.ExportFormat.Json).toBe("json");
    expect(contracts.ExportFormat.Sarif).toBe("sarif");
    expect(contracts.ExportFormat.Csv).toBe("csv");
  });

  it("exposes security VulnRevealer modes and verification states", () => {
    expect(contracts.security.VulnRevealerMode.Reverify).toBe("reverify");
    expect(contracts.security.VerificationState.Passed).toBe("passed");
    expect(contracts.security.VerificationState.Failed).toBe("failed");
    expect(contracts.security.VerificationState.NeedsReview).toBe("needs-review");
  });

  it("keeps packages/contracts strictly framework-free (zero react or @/ imports)", () => {
    const files = walkTsFiles(import.meta.dir);
    expect(files.length).toBeGreaterThan(100);
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content).not.toMatch(/from\s+["'](react|@\/)/);
    }
  });
});
