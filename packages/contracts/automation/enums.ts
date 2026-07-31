/** Automation module — domain-specific enums (not covered by ../common). */

export const TestPriority = { Critical: "critical", High: "high", Medium: "medium", Low: "low" } as const;
export type TestPriority = (typeof TestPriority)[keyof typeof TestPriority];

export const TestStatus = { Active: "active", Draft: "draft", Archived: "archived", Deprecated: "deprecated" } as const;
export type TestStatus = (typeof TestStatus)[keyof typeof TestStatus];

export const AutomationStatus = {
  Automated: "automated",
  SemiAutomated: "semi-automated",
  Manual: "manual",
  NotAutomated: "not-automated",
} as const;
export type AutomationStatus = (typeof AutomationStatus)[keyof typeof AutomationStatus];

export const ResultStatus = {
  Passed: "passed",
  Failed: "failed",
  Blocked: "blocked",
  Skipped: "skipped",
  Flaky: "flaky",
  Running: "running",
} as const;
export type ResultStatus = (typeof ResultStatus)[keyof typeof ResultStatus];

export const ExecutionState = {
  Queued: "queued",
  Starting: "starting",
  Running: "running",
  Waiting: "waiting",
  Retrying: "retrying",
  Completed: "completed",
  Failed: "failed",
  Cancelled: "cancelled",
} as const;
export type ExecutionState = (typeof ExecutionState)[keyof typeof ExecutionState];

export const EnvironmentKind = {
  Development: "development",
  Testing: "testing",
  Staging: "staging",
  Production: "production",
} as const;
export type EnvironmentKind = (typeof EnvironmentKind)[keyof typeof EnvironmentKind];

export const BrowserEngine = { Chrome: "chrome", Edge: "edge", Firefox: "firefox", Safari: "safari" } as const;
export type BrowserEngine = (typeof BrowserEngine)[keyof typeof BrowserEngine];

export const DeviceKind = {
  Android: "android",
  Iphone: "iphone",
  Ipad: "ipad",
  Samsung: "samsung",
  Pixel: "pixel",
  Custom: "custom",
} as const;
export type DeviceKind = (typeof DeviceKind)[keyof typeof DeviceKind];

export const ViewportClass = { Desktop: "desktop", Tablet: "tablet", Mobile: "mobile", Custom: "custom" } as const;
export type ViewportClass = (typeof ViewportClass)[keyof typeof ViewportClass];

export const TriggerKind = {
  Manual: "manual",
  Schedule: "schedule",
  GitPush: "git-push",
  PullRequest: "pull-request",
  Api: "api",
} as const;
export type TriggerKind = (typeof TriggerKind)[keyof typeof TriggerKind];

export const ScheduleCadence = { Daily: "daily", Weekly: "weekly", Monthly: "monthly", Cron: "cron" } as const;
export type ScheduleCadence = (typeof ScheduleCadence)[keyof typeof ScheduleCadence];

export const RunnerEngine = {
  Playwright: "playwright",
  Selenium: "selenium",
  Cypress: "cypress",
  Appium: "appium",
  K6: "k6",
  Jmeter: "jmeter",
  Postman: "postman",
  Newman: "newman",
} as const;
export type RunnerEngine = (typeof RunnerEngine)[keyof typeof RunnerEngine];

export const ArtifactKind = {
  Screenshot: "screenshot",
  Video: "video",
  ConsoleLog: "console-log",
  NetworkLog: "network-log",
  Har: "har",
  Download: "download",
  Upload: "upload",
} as const;
export type ArtifactKind = (typeof ArtifactKind)[keyof typeof ArtifactKind];

export const StepAction = {
  OpenUrl: "open-url",
  Click: "click",
  DoubleClick: "double-click",
  RightClick: "right-click",
  Hover: "hover",
  Type: "type",
  UploadFile: "upload-file",
  DownloadFile: "download-file",
  Wait: "wait",
  Delay: "delay",
  AssertText: "assert-text",
  AssertElement: "assert-element",
  AssertUrl: "assert-url",
  AssertTitle: "assert-title",
  AssertVisibility: "assert-visibility",
  AssertEnabled: "assert-enabled",
  Scroll: "scroll",
  DragDrop: "drag-drop",
  PressKey: "press-key",
  ExecuteJavascript: "execute-javascript",
  TakeScreenshot: "take-screenshot",
  RecordVideo: "record-video",
  ApiRequest: "api-request",
  DatabaseValidation: "database-validation",
  EmailValidation: "email-validation",
} as const;
export type StepAction = (typeof StepAction)[keyof typeof StepAction];

export const LocatorStrategy = {
  Css: "css",
  Xpath: "xpath",
  TestId: "test-id",
  Role: "role",
  Text: "text",
  Label: "label",
  AccessibilityId: "accessibility-id",
} as const;
export type LocatorStrategy = (typeof LocatorStrategy)[keyof typeof LocatorStrategy];
