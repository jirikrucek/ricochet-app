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
The system SHALL show the app's interface text in the language the **visitor** chooses in the language selector, as soon as it is chosen.

#### Scenario: Switching to German on a wide screen
- **GIVEN** a visitor with English as the UI language is on the home page with a viewport 1280px wide
- **WHEN** the visitor chooses "Deutsch" in the nav bar's language selector
- **THEN** the app's interface text is shown in German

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
