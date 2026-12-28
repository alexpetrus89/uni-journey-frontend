# Security checks

| Check | Finds | Where |
|---|---|---|
| gitleaks | passwords, keys and tokens in the Git history | PC (`security-check.ps1`), pre-commit hook, CI |
| ESLint | ways around Angular's escaping (XSS), `eval` | editor, `npx ng lint`, CI |
| CodeQL | data flows from untrusted input to a dangerous call | CI, results in the repository's Security tab |
| zizmor | workflows an attacker could abuse | CI |

```powershell
.\maintenance\security\security-check.ps1                # secrets, whole history
.\maintenance\security\security-check.ps1 -InstallHook   # once per clone: check before every commit
```

## A finding

**A secret (gitleaks).** If it was never committed, take it out of the file and commit again. If it was
pushed, treat it as stolen: revoke or rotate it first, then remove it. Deleting it in a new commit is not
enough, because the history keeps it. A false positive goes into `.gitleaks.toml` as one exact value, with
the reason.

**Code (ESLint, CodeQL).** Fix it. When the use is justified, `eslint-disable-next-line` with the rule and the
reason; in the Security tab, dismiss the alert with a comment.

## Why these tools, and their limits

Any non-trivial property of what a program does is undecidable (Rice, 1953), so a static analyzer
approximates: it misses defects, reports harmless code, or both. The number of findings therefore says
little about a tool. What counts is measured on known defects, planted on purpose:

| Planted defect (2026-12-28) | Semgrep, public rules | ESLint, rules above |
|---|---|---|
| `bypassSecurityTrustHtml` on user input | missed | found |
| assignment to `innerHTML` | missed | found |
| `document.write` | missed | found |
| `eval` | missed | found |

Semgrep is therefore not used here (the backend uses it). Neither tool understands authorization: who may
see what is decided and tested in the backend.
