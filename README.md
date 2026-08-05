# Assurance Hub

بما أنك تعمل مع Lovable، فأنا لا أنصح ببرومبت بسيط مثل "اصنع Dashboard". هذا سيعطيك مشروعاً عادياً.

أنت تريد أن تبني منتج SaaS عالمي من البداية، لذلك يجب أن يكون البرومبت يطلب من Lovable بناء منصة Enterprise كاملة وليس صفحات منفصلة.

استخدم البرومبت التالي كما هو:

You are a Senior Staff Product Designer, Enterprise SaaS UX Architect, and Senior React + TypeScript Frontend Engineer.

Build a world-class enterprise SaaS frontend for an AI-powered Software Quality Assurance, Automation Testing, and Security Testing Platform.

IMPORTANT RULES

- Frontend only.
- Do NOT implement any backend.
- Do NOT use mock business logic that cannot later be connected.
- Every page must communicate through service contracts/interfaces only.
- Every screen must be backend-ready.
- Every action must have loading, empty, success and error states.
- Build production-quality UI.
- Design must feel comparable to GitHub Enterprise, GitLab, Datadog, Snyk, SonarQube, Azure DevOps and Linear.

====================================================

APPLICATION NAME

AI Software Assurance Platform

====================================================

PRIMARY MODULES

1. Dashboard

Executive overview.

Cards:

- Projects
- Active Scans
- Automation Runs
- Security Scans
- Failed Tests
- Critical Vulnerabilities
- Code Quality Score
- Security Score
- Test Coverage
- Performance Trend

Charts:

- Scan history
- Vulnerability trend
- Test execution trend
- Quality trend

Recent Activities

Quick Actions

System Health

====================================================

2. Projects

Repository management.

Support:

- GitHub
- GitLab
- Azure DevOps
- Bitbucket

Project Details

Branches

Languages

Framework

Environment

Pipeline

Project Settings

Members

Tags

====================================================

3. Automation Testing

Professional testing workspace.

Tabs:

UI Testing

API Testing

Mobile Testing

Performance Testing

Regression Testing

Smoke Testing

Suites

Schedules

Parallel Execution

Execution History

Video Recording

Screenshots

Logs

Artifacts

====================================================

4. Security Center

Security Operations dashboard.

Sections:

Web Security

API Security

Cloud Security

Container Security

Dependency Security

Infrastructure Security

Secrets Detection

Configuration Review

====================================================

5. Code Quality

Display:

Code Smells

Duplicated Code

Complexity

Maintainability

Architecture Violations

Dead Code

Performance Problems

Technical Debt

Trend Analysis

====================================================

6. Vulnerability Explorer

Professional vulnerability management.

Table

Severity

CVSS Score

Category

Status

Location

File

Rule

OWASP Mapping

CWE Mapping

Description

Evidence

Recommendation

Fix Status

Filters

Search

Grouping

====================================================

7. AI Analysis

Dedicated AI analysis page.

Explain:

Root Cause

Risk Analysis

Business Impact

Attack Scenario

Fix Recommendation

AI Confidence

False Positive Probability

Related Issues

====================================================

8. Fix Center

Patch Management.

Current Code

Suggested Patch

Diff Viewer

Before

After

Explanation

Approval

Reject

Apply Later

Create Pull Request

====================================================

9. Reports

Generate professional reports.

PDF

Excel

CSV

Executive Report

Developer Report

Security Report

Compliance Report

====================================================

10. Team Management

Users

Roles

Permissions

Organizations

Workspaces

Activity

Audit Log

====================================================

11. Settings

General

Appearance

Notifications

Security

Integrations

AI Providers

Repository Connections

Languages

API Keys

====================================================

LEFT SIDEBAR

Dashboard

Projects

Automation

Security

Quality

AI Analysis

Fix Center

Reports

Team

Settings

====================================================

DESIGN REQUIREMENTS

Modern Enterprise UI

Minimal

Premium

Professional

Excellent spacing

Responsive

Dark Mode

Light Mode

Keyboard shortcuts

Command Palette

Resizable Panels

Dockable Layout

Persistent Navigation

====================================================

COMPONENTS

Professional Tables

Split View

Tree View

Code Viewer

Code Diff Viewer

Timeline

Execution Console

Terminal Viewer

Collapsible Side Panels

Activity Feed

Statistics Cards

Advanced Filters

Tag System

Search Everywhere

Notification Center

====================================================

EVERY PAGE MUST INCLUDE

Loading State

Empty State

Error State

Skeleton Loading

Pagination

Sorting

Filtering

Search

Export

Responsive Layout

====================================================

ARCHITECTURE

Use:

React

TypeScript

Vite

Tailwind CSS

shadcn/ui

TanStack Query

React Router

Zustand

React Hook Form

Zod

Framer Motion

Lucide Icons

Modular Architecture

Feature Based Folder Structure

Shared Components

Reusable Layouts

Reusable Services

====================================================

SERVICES

Do not implement backend.

Create frontend service contracts only.

Examples:

projectService

automationService

securityService

qualityService

vulnerabilityService

reportService

teamService

settingsService

aiAnalysisService

fixCenterService

Every service must expose typed interfaces and be easily replaceable by future ASP.NET Core backend APIs.

====================================================

FINAL GOAL

Generate a complete enterprise SaaS frontend that looks production-ready, scalable, modular, and suitable for Fortune 500 software teams.


لكن لدي اقتراح مهم

أنا لن أبدأ مباشرة في بناء كل هذه الشاشات دفعة واحدة حتى لو كان Lovable يستطيع ذلك.

الأفضل أن نقسم المشروع إلى مراحل مثلما فعلت في مشاريعك السابقة:

Volume 1: Authentication + Dashboard + Projects + Layout + Design System.

Volume 2: Automation Testing Center بالكامل.

Volume 3: Security Center + Vulnerability Explorer.

Volume 4: Code Quality + AI Analysis + Fix Center.

Volume 5: Reports + Team + Settings + SaaS Control Plane.

Volume 6: تجهيز كامل للـ Backend (ASP.NET Core Contracts + API Integration Readiness).

بهذه الطريقة ستكون النتيجة أكثر تنظيماً، وسيحافظ Lovable على جودة الكود والبنية المعمارية بدلاً من إنتاج مشروع ضخم يصعب تطويره لاحقاً.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/59385ab6-155c-4bc1-b5a6-6fbc65335d3d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
