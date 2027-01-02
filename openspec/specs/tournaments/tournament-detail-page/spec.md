# tournament-detail-page Specification

## Purpose

Lets a **visitor** see when and where one **tournament** takes place, and how its **players** finished, on its **tournament detail page**. The page shows the exact dates, the **venue** with a link to its place in Google Maps, the **host country**, and the **tournament results**, can be shared through its URL, and leads back to the **tournament overview** as the **visitor** left it.

## Requirements

### Requirement: Tournament detail page shows one tournament
The system SHALL give each **tournament** a **tournament detail page** with a URL of its own under `/tournaments/`. The page SHALL show the **tournament**'s name as its heading, its exact dates, its **venue**, and its **host country** as a flag with the country's name. It SHALL show a **tournament** of one day with a single date. The page SHALL NOT scroll horizontally at any width from 320px upward.

#### Scenario: Opening a tournament from the overview
- **GIVEN** a tournament "Amber Open" at the venue "Amber Sports Hall" in Poland from 12 to 13 September 2026 exists
- **WHEN** a visitor activates the name of that tournament on the tournament overview
- **THEN** a page with the heading "Amber Open" is shown from its top
- **AND** it shows the date "September 12 – 13, 2026", the venue "Amber Sports Hall", and the Polish flag with "Poland"

#### Scenario: Opening a shared link to a tournament
- **GIVEN** a visitor has opened the tournament detail page of "Amber Open" from 2026
- **WHEN** another visitor opens the same URL
- **THEN** they see "Amber Open" with the date "September 12 – 13, 2026"

#### Scenario: Tournament of one day
- **GIVEN** a tournament "Aspen Open" that takes place only on 7 December 2025 exists
- **WHEN** a visitor opens its tournament detail page
- **THEN** the date reads "December 7, 2025"

#### Scenario: Tournament detail page on a phone
- **GIVEN** a tournament "Amber Open" exists
- **WHEN** a visitor opens its tournament detail page with a viewport 320px wide
- **THEN** its name, date, venue, and country are shown
- **AND** the page does not scroll horizontally

### Requirement: Venue links to its place in Google Maps
The system SHALL show the **venue**'s name as a link that opens the **venue** in Google Maps in a new tab. The link SHALL show that it leads out of the app, and SHALL tell a screen reader that it opens Google Maps in a new tab.

#### Scenario: Opening the venue in Google Maps
- **GIVEN** a visitor is on the tournament detail page of "Amber Open"
- **WHEN** the visitor activates the venue "Amber Sports Hall"
- **THEN** the venue's place in Google Maps opens in a new tab
- **AND** the tournament detail page stays open

#### Scenario: Screen reader announces where the venue link leads
- **GIVEN** the active UI language is English
- **AND** a visitor is on the tournament detail page of "Amber Open"
- **WHEN** a screen reader reaches the venue
- **THEN** it announces a link that names "Amber Sports Hall" and says that it opens Google Maps in a new tab

### Requirement: Visitor can return to the tournament overview they left
The **tournament detail page** SHALL have a "Back to tournaments" link in every state. It SHALL lead to the **tournament overview** with the sort, **filter**, and page the **visitor** left, also after a reload. For a **visitor** who didn't come from the **tournament overview**, it SHALL lead to the default view.

#### Scenario: Returning to the view the visitor left
- **GIVEN** a visitor has opened a tournament from <the view>
- **WHEN** the visitor activates "Back to tournaments"
- **THEN** the tournament overview shows <the view> again

Examples:

| the view |
| --- |
| tournaments in Czechia sorted by name from Z to A |
| page 2 |

#### Scenario: Returning after a reload
- **GIVEN** a visitor has opened a tournament from the tournament overview filtered by the country Poland
- **AND** the visitor has reloaded the tournament detail page
- **WHEN** the visitor activates "Back to tournaments"
- **THEN** only tournaments in Poland are listed

#### Scenario: Going back in the browser
- **GIVEN** a visitor has opened a tournament from the tournament overview filtered by the country Poland
- **WHEN** the visitor goes back in the browser
- **THEN** only tournaments in Poland are listed

#### Scenario: Leaving a tournament opened from a shared link
- **GIVEN** a visitor has opened a shared link to a tournament
- **WHEN** the visitor activates "Back to tournaments"
- **THEN** the tournament overview shows tournaments in every host country, newest first

### Requirement: Tournament detail page shows loading, error, and missing states
The system SHALL show a loading state while the **tournament** is being fetched. If fetching fails, it SHALL show an error message with a Retry action. If the URL belongs to no **tournament**, it SHALL say that the **tournament** doesn't exist, without a Retry action.

#### Scenario: Tournament is loading
- **GIVEN** a tournament is still being fetched
- **WHEN** a visitor opens its tournament detail page
- **THEN** a loading state is shown in place of the tournament

#### Scenario: Retry after a tournament fails to load
- **GIVEN** a tournament detail page shows "The tournament couldn't be loaded." with a Retry action
- **AND** the tournament can now be fetched
- **WHEN** the visitor activates Retry
- **THEN** the tournament is shown

#### Scenario: Tournament that doesn't exist
- **GIVEN** no tournament has the URL `<url>`
- **WHEN** a visitor opens `<url>`
- **THEN** "This tournament doesn't exist" is shown
- **AND** a "Back to tournaments" link is shown
- **AND** no Retry action is shown

Examples:

| url |
| --- |
| `/tournaments/999999` |
| `/tournaments/abc` |

### Requirement: Tournament detail page is translated into every supported UI language
The system SHALL show all text of the **tournament detail page**, dates and the country name included, in each of the six supported UI languages. Names of **tournaments** and **venues** SHALL stay as they are stored.

#### Scenario: Tournament detail page follows the UI language
- **GIVEN** the active UI language is <language>
- **AND** a tournament "Amber Open" in Poland from 12 to 13 September 2026 exists
- **WHEN** a visitor opens its tournament detail page
- **THEN** the labels and the link back are shown in <language>
- **AND** the date reads <date> and the country reads <country>

Examples:

| language | date | country |
| --- | --- | --- |
| English | September 12 – 13, 2026 | Poland |
| Czech | 12.–13. 9. 2026 | Polsko |
| German | 12.–13. September 2026 | Polen |
| Polish | 12–13 września 2026 | Polska |
| Dutch | 12–13 september 2026 | Polen |
| Hungarian | 2026. szeptember 12–13. | Lengyelország |
