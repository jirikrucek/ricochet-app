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

### Requirement: Tournament detail page shows the tournament results
The **tournament detail page** SHALL show the **tournament results** of its **tournament** in one table with the columns **Place**, Player, **Nationality**, and **Points**. The table SHALL have one row for every **player** with a result in that **tournament**, ordered by **place** from the winner down, without paging. The Player column SHALL show the full name as `first name [surname prefix] surname [surname suffix]`, leaving out any part a **player** does not have.

#### Scenario: Results listed from the winner down
- **GIVEN** the tournament "Amber Open" from September 2026 has the results

  | place | player | nationality | points |
  | --- | --- | --- | --- |
  | 1 | Pieter de Vries | Netherlands | 100 |
  | 2 | Jana Nováková | Czechia | 80 |
  | 3 | Tomáš Kovář jr. | Czechia | 65 |
  | 4 | Anna Szabó | Hungary | 50 |
  | 5 | Lukas Wagner | Germany | 40 |
- **WHEN** a visitor opens its tournament detail page
- **THEN** the table of results has the columns Place, Player, Nationality, and Points
- **AND** it lists exactly those five players in that order, each with their place, flag, and points

#### Scenario: Results of another edition of a tournament
- **GIVEN** Jana Nováková finished on place 2 of "Amber Open" in 2026 and on place 1 of "Amber Open" in 2025
- **AND** Anna Szabó has a result in 2026 and none in 2025
- **WHEN** a visitor opens the tournament detail page of "Amber Open" from 2025
- **THEN** Jana Nováková is listed on place 1
- **AND** Anna Szabó is not listed

### Requirement: Tournament results fit a phone
The **tournament results** SHALL be shown in the same table at every viewport width from 320px upward, and the page SHALL NOT scroll horizontally.

#### Scenario: Tournament results on a phone
- **GIVEN** the tournament "Amber Open" has results
- **WHEN** a visitor opens its tournament detail page with a viewport 320px wide
- **THEN** every result is shown with its place, player, flag, and points
- **AND** the page does not scroll horizontally

#### Scenario: Tournament results on a phone with a long unbroken name
- **GIVEN** a player whose first name and surname are each over 40 letters long, with no space or hyphen, has a result in a tournament
- **WHEN** a visitor opens its tournament detail page with a viewport 320px wide
- **THEN** the player is shown in the table of results
- **AND** the page does not scroll horizontally

### Requirement: Tournament results show nationality as a flag
The **tournament results** SHALL show a **player**'s **nationality** as a flag only. The flag SHALL have an accessible name and a tooltip, both giving the nationality name in the current UI language.

#### Scenario: Tooltip shows a player's nationality
- **GIVEN** the active UI language is English
- **AND** a visitor is on the tournament detail page of a tournament in which a player with nationality HU has a result
- **WHEN** the visitor hovers over or focuses that player's flag
- **THEN** a tooltip reads "Hungary"

### Requirement: Tournament without results says so
For a **tournament** without **tournament results**, the **tournament detail page** SHALL show a message that there are none yet in place of the table.

#### Scenario: Tournament without results
- **GIVEN** the tournament "Aspen Open" has no results
- **WHEN** a visitor opens its tournament detail page
- **THEN** "No results yet" is shown below its date, venue, and country
- **AND** no table is shown

### Requirement: Tournament results load and fail on their own
The **tournament detail page** SHALL show the **tournament**'s name, dates, **venue**, and **host country** without waiting for its **tournament results**. It SHALL show a loading state while the results are being fetched. If fetching them fails, it SHALL show an error message with a Retry action in place of the results and keep the rest of the page visible.

#### Scenario: Results are loading
- **GIVEN** the results of "Amber Open" are still being fetched
- **WHEN** a visitor opens its tournament detail page
- **THEN** its name, date, venue, and country are shown
- **AND** a loading state is shown in place of the results

#### Scenario: Retry after the results fail to load
- **GIVEN** the tournament detail page of "Amber Open" shows its name, date, venue, and country
- **AND** it shows "The results couldn't be loaded." with a Retry action in place of the results
- **AND** the results can now be fetched
- **WHEN** the visitor activates Retry
- **THEN** the results are shown

### Requirement: Tournament results are translated into every supported UI language
The system SHALL show the column names of the **tournament results**, the nationality names, and the message for a **tournament** without results in each of the six supported UI languages. Names of **players** SHALL stay as they are stored.

#### Scenario: Results follow the UI language
- **GIVEN** the active UI language is <language>
- **AND** Pieter de Vries from the Netherlands won the tournament "Amber Open"
- **WHEN** a visitor opens its tournament detail page
- **THEN** the columns of the results read <columns>
- **AND** the flag of Pieter de Vries is named <nationality>

Examples:

| language | columns | nationality |
| --- | --- | --- |
| English | Place, Player, Nationality, Points | Netherlands |
| Czech | Místo, Hráč, Národnost, Body | Nizozemsko |
| German | Platz, Spieler, Nationalität, Punkte | Niederlande |
| Polish | Miejsce, Gracz, Narodowość, Punkty | Niderlandy |
| Dutch | Plaats, Speler, Nationaliteit, Punten | Nederland |
| Hungarian | Hely, Játékos, Nemzetiség, Pont | Hollandia |

#### Scenario: Message for a tournament without results follows the UI language
- **GIVEN** the active UI language is <language>
- **AND** the tournament "Aspen Open" has no results
- **WHEN** a visitor opens its tournament detail page
- **THEN** <message> is shown

Examples:

| language | message |
| --- | --- |
| English | No results yet |
| Czech | Zatím žádné výsledky |
| German | Noch keine Ergebnisse |
| Polish | Nie ma jeszcze wyników |
| Dutch | Nog geen resultaten |
| Hungarian | Még nincsenek eredmények |
