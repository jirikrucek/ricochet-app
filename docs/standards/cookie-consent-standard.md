# Cookie Consent Standard

Apply [ADR 0039](../adr/ADR0039-separate-technical-uses-from-personalization.md) to cookies, local storage, session storage and storage used by third-party SDKs. Include reporting that runs independently of the choice.

## Classify each purpose

For each new or changed use, record the following in the change proposal or issue so a reviewer can check it against the implementation.

- What the app stores or sends, the storage key or cookie name if present, and who receives the data.
- Why it is used, how long it lasts and what removes it.
- Which category in ADR 0039 applies, why, and what happens before a decision, after refusal, after approval and on withdrawal.

Classify each purpose separately. A library already used for technical reporting may introduce a new purpose when its configuration changes.

## Preserve the scope of earlier choices

Before reusing a saved decision, state whether the original prompt covered the new use. If the purpose falls outside that choice, keep it off until the **visitor** explicitly approves it. Document how existing approvals and refusals carry forward. A new storage key alone grants no permission.

Check approval at the point of each optional read and write, including startup, automatic caching and changes from another tab. On withdrawal, stop using the affected preference immediately and remove it from storage. Preserve the refusal and unrelated site data. If storage is blocked, explain what may return on reload and how to clear it.

## Match the policy to the running app

Update the localized policy for each affected use. Explain its purpose, storage mechanism, duration, recipients and how to change the choice. Describe reporting separately from cookies when it sends requests without setting a cookie.

Cover the behavior in tests at the levels in the [Testing Standard](testing-standard.md). Check a fresh browser, both decisions, reload and withdrawal. For a changed purpose, test with a decision saved before the change. Verify actual cookies, browser storage and outgoing requests against the policy, including any access before the prompt appears.
