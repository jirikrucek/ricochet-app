# language-selection Specification

## Purpose

Lets visitors pick the app's UI language from a selector whose labels stay recognizable no matter which language is currently active.

## Requirements

### Requirement: Language options display native names
The system SHALL label each language option in the language selector with that language's native name (endonym), not a translation of the language name into the currently active UI language.

#### Scenario: Native name shown regardless of active locale
- **GIVEN** the active UI language is Czech
- **WHEN** the visitor opens the language selector
- **THEN** the option for English reads "English" and the option for German reads "Deutsch", not their Czech translations

#### Scenario: Selected language's native name shown when collapsed
- **GIVEN** a language is selected
- **WHEN** the selector is collapsed
- **THEN** the selector displays that language's native name

### Requirement: Language options display a country flag icon
The system SHALL display a country flag icon next to each language's native name, both in the collapsed selector and in each option of the selector list.

#### Scenario: Flag shown for each supported language
- **WHEN** the visitor opens the language selector list
- **THEN** each option shows a flag paired with the language's native name, using CZ for Czech, DE for German, PL for Polish, NL for Dutch, HU for Hungarian, and GB for English

#### Scenario: Flag shown when collapsed
- **GIVEN** a language is selected
- **WHEN** the selector is collapsed
- **THEN** the selector shows that language's flag alongside its native name

### Requirement: Flag icon is decorative to assistive technology
The system SHALL rely on the native language name, not the flag icon, as the accessible label for a language option.

#### Scenario: Screen reader announces only the language name
- **WHEN** a screen reader reads a language option or the collapsed selector
- **THEN** it announces the native language name and does not announce the flag icon

### Requirement: Choosing a language translates the interface
The system SHALL show the app's interface text in the language the **visitor** chooses in the language selector, as soon as that language has loaded.

#### Scenario: Switching to German on a wide screen
- **GIVEN** a visitor with English as the UI language is on the home page with a viewport 1280px wide
- **WHEN** the visitor chooses "Deutsch" in the nav bar's language selector
- **THEN** the app's interface text is shown in German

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

### Requirement: Page language follows the UI language
The system SHALL set the language of the page (the `lang` attribute of the root `html` element) to the code of the language the interface is shown in: `en`, `cs`, `de`, `pl`, `nl` or `hu`. It SHALL do so when the page loads, and again whenever the **visitor** chooses another language. When the browser's language is not one of the supported languages, the interface is shown in English and the page language SHALL be `en`.

#### Scenario: Choosing a language sets the page language
- **GIVEN** a **visitor** on the home page with <from> as the UI language
- **WHEN** the **visitor** chooses <language> in the language selector
- **THEN** the page language is <code>

Examples:

| from | language | code |
| --- | --- | --- |
| German | English | en |
| English | Czech | cs |
| English | German | de |
| English | Polish | pl |
| English | Dutch | nl |
| English | Hungarian | hu |

#### Scenario: A detected language sets the page language
- **GIVEN** a **visitor** whose browser prefers Czech (`cs-CZ`) and who has chosen no language
- **WHEN** the **visitor** opens `/players`
- **THEN** the interface is shown in Czech
- **AND** the page language is `cs`

#### Scenario: An unsupported browser language sets the page language to English
- **GIVEN** a **visitor** whose browser prefers French (`fr-FR`) and who has chosen no language
- **WHEN** the **visitor** opens `/players`
- **THEN** the interface is shown in English
- **AND** the page language is `en`
