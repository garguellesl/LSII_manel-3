# Maven Central CI retry

**Approval status:** Approved by the delivery owner; confirmation recorded on 2026-12-11
**Request authorization:** User request in this session (2026-12-04)
**Approved on:** 2026-12-11 (confirmation date)
**Approved by:** Responsable de entrega de manel-3, según su confirmación en el chat
**Used for:** Diagnose and fix Maven Central rate-limit failure in GitHub Actions PR CI.
**Provider:** Codex
**Approval evidence:** [Delivery confirmation](README.md)

## Prompt

> Fix the failing GitHub Actions job "Pull Request CI / build-and-test (pull_request)".
> Analyze the Actions logs, identify the root cause of the failure, and implement a fix.
> Job ID: 144967949821
> Job URL: /garguellesl/LSII_manel-3/actions/runs/47311558906/job/144967949821?pr=63

## Notes

The frontend build and 520 tests passed. Maven Central returned HTTP 429 while Maven was resolving the Spring Boot parent during wrapper generation. The workflow now configures bounded Maven Resolver HTTP retries for wrapper generation and backend verification. See `docs/ai/tasks/party-rick-roll.md`.
