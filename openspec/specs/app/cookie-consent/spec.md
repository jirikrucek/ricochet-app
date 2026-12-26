# cookie-consent Specification

## Purpose

Lets a **visitor** see what the app stores and sends, and decide whether it may remember their language. Technical uses, such as remembering the decision and error reporting, stay on whatever they choose, and the cookie policy explains them.

## Requirements

### Requirement: Informed choice on first visit

The app SHALL offer Accept and Decline for personalization and a cookie policy link while the **visitor** has no recorded choice. In every supported language the policy SHALL separate technical uses, which are always on, from optional language persistence. It SHALL explain the purpose and duration of each storage use, what Sentry receives and how to change the decision.

#### Scenario: Reading the policy before deciding

- **GIVEN** a **visitor** with no previous choice uses Czech
- **WHEN** they open the policy from the prompt
- **THEN** the Czech policy explains that remembering the decision and configured Sentry reporting stay active even if they decline personalization
- **AND** it says that Sentry receives a record of the visit and their IP address
- **AND** they can accept or decline saving their language

### Requirement: Keyboard focus after a choice

The app SHALL move keyboard focus to the page content when a choice closes the prompt, whether the **visitor** made it in the prompt or in the policy opened from it.

#### Scenario: Deciding with the keyboard

- **GIVEN** a **visitor** with no recorded choice uses the keyboard
- **WHEN** they accept or decline in the prompt or in the policy opened from it
- **THEN** the prompt closes
- **AND** keyboard focus is on the page content

### Requirement: Remember and revise the decision

The app SHALL remember either choice without expiry while the browser retains it. A **visitor** SHALL be able to reopen the policy on every page and change the decision.

The **visitor** SHALL be able to switch languages immediately. The app SHALL use a saved language only with personalization approval and SHALL forget it on withdrawal.

#### Scenario: Switching language before a decision

- **GIVEN** a **visitor** with an English browser has no recorded choice
- **WHEN** they choose German
- **THEN** the interface switches to German immediately
- **AND** reloading returns the interface to English and shows the prompt again

#### Scenario: Declining and returning

- **GIVEN** a **visitor** with an English browser declined personalization and switched to German
- **WHEN** they return to the app
- **THEN** the interface is in English and the prompt stays closed
- **AND** the policy offers the option to accept

#### Scenario: Accepting after a refusal

- **GIVEN** a **visitor** who declined has chosen German in an English browser
- **WHEN** they accept from the policy and reload
- **THEN** the interface is in German
- **AND** the prompt stays closed

#### Scenario: Withdrawing approval

- **GIVEN** a **visitor** who accepted has chosen German in an English browser
- **WHEN** they decline from the policy and reload
- **THEN** the interface is in English
- **AND** the prompt stays closed
