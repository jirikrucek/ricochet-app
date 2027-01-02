## ADDED Requirements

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
