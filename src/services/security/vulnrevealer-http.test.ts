import { afterEach, describe, expect, it } from "bun:test";
import { isHttpAdapterEnabled, ServiceError } from "../http";
import { httpScanService, httpSecurityReportService } from "./http";
import { securityReportService } from "./index";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.VITE_USE_HTTP_VULNREVEALER;
  delete process.env.VITE_USE_HTTP_SECURITY;
  delete process.env.VITE_USE_HTTP_ADAPTERS;
  delete process.env.VITE_API_BASE;
});

describe("VulnRevealer Frontend Feature Flag & HTTP Adapters", () => {
  it("defaults Feature Flag to false so Lovable preview never requires a live backend", () => {
    expect(isHttpAdapterEnabled()).toBe(false);
    expect(isHttpAdapterEnabled("SECURITY")).toBe(false);

    process.env.VITE_USE_HTTP_VULNREVEALER = "true";
    expect(isHttpAdapterEnabled("SECURITY")).toBe(true);
  });

  it("sends scan creation and post-fix reverify payloads to /api/v1/security/scans", async () => {
    process.env.VITE_API_BASE = "http://localhost:5080/api/v1";
    const calls: { url: string; method?: string; body?: string }[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, method: init?.method, body: typeof init?.body === "string" ? init.body : undefined });
      return new Response(
        JSON.stringify({
          id: "00000000-0000-0000-0000-0000000000aa",
          name: "VulnRevealer Scan",
          engine: "vulnrevealer-deterministic",
          profile: "quick",
          executionMode: "static-code",
          isolationMode: "restricted-subprocess",
          reportLanguage: "ar",
          domains: ["secrets"],
          targets: [{ label: "src", type: "repository", identifier: "./src" }],
          status: "queued",
          progress: 0,
          currentPhase: "Queued",
          triggeredBy: "operator",
          findings: { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
          requestsSent: 0,
          durationMs: 0,
          createdAt: "2026-12-23T12:00:00Z",
          updatedAt: "2026-12-23T12:00:00Z",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;

    const scan = await httpScanService.create({
      name: "VulnRevealer Scan",
      profile: "quick",
      domains: ["secrets"],
      targetIds: ["./src"],
      executionMode: "static-code",
      reportLanguage: "ar",
      authorization: {
        authorizedBy: "lead",
        scopeStatement: "Authorized local test",
        allowedHosts: [],
        allowedPaths: ["./src"],
        confirmedAt: "2026-12-23T12:00:00Z",
      },
    });

    expect(scan.engine).toBe("vulnrevealer-deterministic");
    expect(calls[0].url).toBe("http://localhost:5080/api/v1/security/scans");
    expect(calls[0].method).toBe("POST");

    await httpScanService.reverify!({
      findingId: "00000000-0000-0000-0000-0000000000bb",
      targetIdentifier: "./src",
      reportLanguage: "ar",
      authorization: {
        authorizedBy: "lead",
        scopeStatement: "Authorized post-fix verification",
        allowedHosts: [],
        allowedPaths: ["./src"],
        confirmedAt: "2026-12-23T12:00:00Z",
      },
    });
    expect(calls[1].url).toBe("http://localhost:5080/api/v1/security/scans/reverify");
  });

  it("maps RFC 7807 ProblemDetails errors into ServiceError", async () => {
    process.env.VITE_API_BASE = "http://localhost:5080/api/v1";
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          type: "https://httpstatuses.com/403",
          title: "Forbidden",
          detail: "Target host is blocked by SSRF protection.",
        }),
        { status: 403, headers: { "Content-Type": "application/problem+json" } },
      )) as typeof fetch;

    let caught: unknown;
    try {
      await httpSecurityReportService.list();
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ServiceError);
    expect((caught as ServiceError).status).toBe(403);
    expect((caught as ServiceError).message).toContain("SSRF");
  });

  it("generates local Lovable-safe Arabic RTL HTML and SARIF 2.1.0 reports when Feature Flag is off", async () => {
    const arReport = await securityReportService.generate("technical", "html", { language: "ar" });
    expect(arReport.direction).toBe("rtl");
    expect(arReport.language).toBe("ar");

    const htmlBlob = await securityReportService.download!(arReport.id);
    const htmlText = await htmlBlob.text();
    expect(htmlText).toContain('lang="ar" dir="rtl"');
    expect(htmlText).toContain("VulnRevealer");

    const sarifReport = await securityReportService.generate("technical", "sarif", { language: "ar" });
    const sarifBlob = await securityReportService.download!(sarifReport.id);
    const sarifJson = JSON.parse(await sarifBlob.text()) as { version: string; runs: { tool: { driver: { name: string } } }[] };
    expect(sarifJson.version).toBe("2.1.0");
    expect(sarifJson.runs[0].tool.driver.name).toBe("VulnRevealer");
  });
});
