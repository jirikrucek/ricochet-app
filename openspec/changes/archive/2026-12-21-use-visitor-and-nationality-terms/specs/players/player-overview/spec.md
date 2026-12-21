## ADDED Requirements

### Requirement: Nationality is shown as a flag with a localized nationality name
The system SHALL show a **player**'s **nationality** as a flag only. Each flag SHALL have an accessible name and a tooltip, both giving the nationality name in the current UI language.

#### Scenario: Flag named in the current UI language
- **GIVEN** the active UI language is Czech
- **AND** a player with nationality DE exists
- **WHEN** a screen reader reaches that player's flag
- **THEN** it announces "Německo"

#### Scenario: Tooltip shows the nationality name
- **GIVEN** the active UI language is English
- **AND** a player with nationality HU exists
- **WHEN** the visitor hovers over or focuses that player's flag
- **THEN** a tooltip reads "Hungary"

## MODIFIED Requirements

### Requirement: Visitor can filter players by nationality
The system SHALL offer a single-select **nationality** filter in the **filters panel**. Its first option SHALL be "All", which is the default. Its other options SHALL show a flag with the nationality name in the current UI language, and SHALL offer the **nationalities** of existing **players** and nothing else, apart from the **nationality** that is applied, which stays offered even when no **player** has it, so that it can always be seen and removed.

#### Scenario: Filtering by one nationality
- **GIVEN** players with the nationalities CZ, DE, and PL exist
- **WHEN** the visitor chooses the nationality Germany in the filters panel and activates Apply
- **THEN** only players with nationality DE are listed

#### Scenario: Only nationalities present among players are offered
- **GIVEN** players exist only with the nationalities CZ and NL
- **WHEN** the visitor opens the nationality filter in the filters panel
- **THEN** the options are All, Czechia, and Netherlands, each nationality with its flag

#### Scenario: An applied nationality that no player has stays offered
- **GIVEN** players exist only with the nationalities CZ and NL
- **WHEN** a visitor opens a link to the player overview filtered by the nationality United Kingdom
- **THEN** the Filters button shows the count 1
- **AND** a chip with the United Kingdom flag and "United Kingdom" is shown with Clear all filters

#### Scenario: Returning to all nationalities
- **GIVEN** the player overview is filtered by the nationality Germany
- **WHEN** the visitor chooses "All" in the nationality filter and activates Apply
- **THEN** players of every nationality are listed

### Requirement: Applied filters are shown beside the filters button
The **filters button** SHALL show how many **filters** are applied whenever at least one is. Each **applied filter** SHALL be shown as a chip beside the **filters button**, and the **nationality** chip SHALL show the flag and the nationality name. Activating a chip SHALL remove that **applied filter**. When no **filter** is applied, no count and no chip SHALL be shown.

#### Scenario: No filter applied
- **GIVEN** players exist
- **WHEN** a visitor opens the player overview
- **THEN** the Filters button shows no count
- **AND** no chips are shown

#### Scenario: Applied filters are visible with the panel closed
- **GIVEN** the visitor has applied the nationality Czechia and the sex Female
- **WHEN** the filters panel is closed
- **THEN** the Filters button shows the count 2
- **AND** a chip with the Czech flag and "Czechia" is shown
- **AND** a chip "Female" is shown

#### Scenario: Removing one applied filter
- **GIVEN** the visitor has applied the nationality Czechia and the sex Female
- **WHEN** the visitor removes the "Female" chip
- **THEN** players of both sexes with nationality CZ are listed
- **AND** the Filters button shows the count 1
- **AND** only the "Czechia" chip remains

### Requirement: Player overview is translated into every supported UI language
The system SHALL show all **player overview** text, including headings, column headers, the **filters button**, the **filters panel** and its labels and options, **applied filter** chips, Clear all filters, the live announcements, nationality names, **sex** labels, pagination, summaries, and state messages, in each of the six supported UI languages.

#### Scenario: Page text follows the UI language
- **GIVEN** the active UI language is <language>
- **WHEN** a visitor opens the player overview
- **THEN** the column headers, the Filters button, and pagination are shown in <language>

Examples:

| language |
| --- |
| English |
| Czech |
| German |
| Polish |
| Dutch |
| Hungarian |

#### Scenario: Filters panel text follows the UI language
- **GIVEN** the active UI language is <language>
- **WHEN** the visitor opens the filters panel
- **THEN** its title, labels, options, and Apply button are shown in <language>

Examples:

| language |
| --- |
| English |
| Czech |
| German |
| Polish |
| Dutch |
| Hungarian |

## REMOVED Requirements

### Requirement: Nationality is shown as a flag with a localized country name
**Reason**: The requirement and its scenario "Tooltip shows the country name" say "country" for a **nationality**, against the glossary. The requirement is added again as "Nationality is shown as a flag with a localized nationality name", with its scenario "Tooltip shows the nationality name" and the same behavior; a modified requirement cannot rename a scenario.

**Migration**: None. The new requirement states the same behavior in the glossary's terms.
