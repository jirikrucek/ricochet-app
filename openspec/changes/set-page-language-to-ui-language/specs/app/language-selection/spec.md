## ADDED Requirements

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
