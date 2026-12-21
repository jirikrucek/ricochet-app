## MODIFIED Requirements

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
