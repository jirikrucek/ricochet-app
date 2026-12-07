---
name: pin-fixed-point
description: "Resolve a fixed point (a SHA, branch or tag; default origin/main) to the base, its merge-base SHA with HEAD. Use when a skill assesses a branch's diff against a fixed point."
user-invocable: false
---

The **fixed point** is what the user supplied (SHA, branch, tag); default to `origin/main`. The **base** is its merge-base SHA with `HEAD`.

Resolve the fixed point to the base in one call that passes the fixed point only as a single-quoted value, the first line of the block below. Fetch `main` from `origin` first when the fixed point is `origin/main`. Accept a fixed point made of letters, digits, `.`, `_`, `/` and `-` that does not start with `-`; ask the user about any other.

```bash
fixed_point='origin/main'
( [ "$fixed_point" != 'origin/main' ] || git fetch origin main ) &&
  git rev-parse --verify --quiet --end-of-options "$fixed_point^{commit}" >/dev/null &&
  git merge-base "$fixed_point" HEAD
```

Done when the call prints the base's SHA. A failed fetch or a fixed point that fails to resolve ends the calling skill's run with that reason, before it does anything else.
