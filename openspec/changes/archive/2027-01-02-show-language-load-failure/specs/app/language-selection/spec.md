## ADDED Requirements

### Requirement: A language that can't load is explained

When the language a **visitor** chooses can't be loaded, the system SHALL keep the page in the current UI language, without reloading it, and SHALL show a message at the language selector the **visitor** used. The message SHALL name the chosen language by its native name, ask the **visitor** in the current UI language to reload the page and choose the language again, and offer a button that reloads the page.

#### Scenario: Chosen language can't be loaded

- **GIVEN** a **visitor** with English as the UI language has a page open whose language files no longer exist on the server
- **WHEN** the **visitor** chooses "Deutsch" in the language selector
- **THEN** a message at the language selector says that Deutsch couldn't be loaded and asks them to reload the page and choose it again
- **AND** the interface and the language selector stay in English

#### Scenario: Message follows the current UI language

- **GIVEN** a **visitor** with Czech as the UI language
- **WHEN** the **visitor** chooses "Deutsch" and it can't be loaded
- **THEN** the message is shown in Czech

#### Scenario: Chosen language can't be loaded from the phone menu

- **GIVEN** a **visitor** on a phone has opened the menu
- **WHEN** the **visitor** chooses "Deutsch" in the menu's language selector and it can't be loaded
- **THEN** the message is shown in the menu, below the language selector

#### Scenario: Reloading the page from the message

- **GIVEN** a **visitor** sees the message that Deutsch couldn't be loaded
- **WHEN** the **visitor** reloads the page with the message's button and chooses "Deutsch" again
- **THEN** the interface is shown in German

### Requirement: The language message stays until the visitor acts

The system SHALL keep showing the message that a language couldn't be loaded until the **visitor** chooses a language again or closes the message.

#### Scenario: Choosing the language again after a dropped connection

- **GIVEN** a **visitor** sees the message that Deutsch couldn't be loaded because their connection dropped
- **WHEN** the connection is back and the **visitor** chooses "Deutsch" again without reloading the page
- **THEN** the interface is shown in German
- **AND** the message is gone

#### Scenario: Closing the message

- **GIVEN** a **visitor** sees the message that Deutsch couldn't be loaded
- **WHEN** the **visitor** closes the message
- **THEN** the message is gone and the interface stays in English
- **AND** keyboard focus is on the language selector

## MODIFIED Requirements

### Requirement: Choosing a language translates the interface
The system SHALL show the app's interface text in the language the **visitor** chooses in the language selector, as soon as that language has loaded.

#### Scenario: Switching to German on a wide screen
- **GIVEN** a visitor with English as the UI language is on the home page with a viewport 1280px wide
- **WHEN** the visitor chooses "Deutsch" in the nav bar's language selector
- **THEN** the app's interface text is shown in German
