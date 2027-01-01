# tournament-overview Specification

## Purpose

Lets a **visitor** see which Ricochet **tournaments** take place, when and in which country, on the **tournament overview**. The **visitor** can sort them by name or date, filter them by **host country**, and page through them, and can share or reload any view through its URL.

## Requirements

### Requirement: Tournament overview lists every tournament in a table
The system SHALL show the **tournament overview** at `/tournaments` as a table with three columns: Name, Date, and Country. The Date column SHALL show the month and year in the format of the current UI language, and both months when a **tournament** ends in a later month than it starts. The table SHALL be used at every viewport width from 320px upward, and the page SHALL NOT scroll horizontally.

#### Scenario: Tournaments shown with name, month, and host country
- **GIVEN** a tournament "Amber Open" in Poland from 12 to 13 September 2026 exists
- **WHEN** a visitor opens the tournament overview
- **THEN** the table has the columns Name, Date, and Country
- **AND** a row shows "Amber Open", "September 2026", and the Polish flag

#### Scenario: Tournament that runs into the next month
- **GIVEN** a tournament "Harbour Cup" from 31 January to 1 February 2026 exists
- **WHEN** a visitor opens the tournament overview
- **THEN** the Date column shows "January – February 2026" for "Harbour Cup"

#### Scenario: Tournament table kept on a phone
- **GIVEN** tournaments exist
- **WHEN** a visitor opens the tournament overview with a viewport 320px wide
- **THEN** the tournaments are shown in a table with the Name, Date, and Country columns
- **AND** the page does not scroll horizontally

### Requirement: Host country is shown as a flag with a localized country name
The system SHALL show a **tournament**'s **host country** as a flag only. Each flag SHALL have an accessible name and a tooltip, both giving the country name in the current UI language.

#### Scenario: Host country named in the current UI language
- **GIVEN** the active UI language is Czech
- **AND** a tournament in Germany exists
- **WHEN** a screen reader reaches that tournament's flag
- **THEN** it announces "Německo"

#### Scenario: Tooltip shows the country name
- **GIVEN** the active UI language is English
- **AND** a tournament in Hungary exists
- **WHEN** the visitor hovers over or focuses that tournament's flag
- **THEN** a tooltip reads "Hungary"

### Requirement: Tournaments are sorted by date, newest first, by default
The system SHALL sort **tournaments** by their exact end date, newest first, by default. It SHALL break ties by start date, newest first, then by name from A to Z. The opposite direction SHALL reverse every key.

#### Scenario: Default order is newest first
- **GIVEN** tournaments that end in March 2026, November 2026, and September 2025 exist
- **WHEN** a visitor opens the tournament overview
- **THEN** they are listed in the order November 2026, March 2026, September 2025

#### Scenario: Tournaments in the same month
- **GIVEN** a tournament "Amber Open" that ends on 13 September 2026 and a tournament "Linden Cup" that ends on 27 September 2026 exist
- **WHEN** a visitor opens the tournament overview
- **THEN** "Linden Cup" is listed before "Amber Open"

#### Scenario: Tournaments that end on the same day
- **GIVEN** tournaments "Birch Cup" and "Maple Cup" from 9 to 10 May 2026, and a tournament "Granite Open" from 8 to 10 May 2026 exist
- **WHEN** a visitor opens the tournament overview
- **THEN** they are listed in the order "Birch Cup", "Maple Cup", "Granite Open"

### Requirement: Visitor can sort tournaments by name or date
The system SHALL let the **visitor** sort by the Name or the Date column by activating its header. Activating the header of the sorted column SHALL reverse its direction. Activating the other header SHALL sort by that column, ascending for the name and newest first for the date. The sorted header SHALL show the direction visually and expose it through `aria-sort`, and the other SHALL report none.

#### Scenario: Sorting by name
- **GIVEN** the tournament overview is sorted by date
- **WHEN** the visitor activates the Name column header
- **THEN** the tournaments are sorted by name from A to Z
- **AND** the Name header shows an ascending indicator and reports `aria-sort="ascending"`
- **AND** the Date header reports no sort direction

#### Scenario: Reversing the sort direction
- **GIVEN** the tournament overview is sorted by date, newest first
- **WHEN** the visitor activates the Date column header
- **THEN** the tournaments are sorted by date, oldest first
- **AND** the Date header reports `aria-sort="ascending"`

#### Scenario: Returning to the date sort
- **GIVEN** the tournament overview is sorted by name
- **WHEN** the visitor activates the Date column header
- **THEN** the tournaments are sorted by date, newest first

### Requirement: Tournament names sort by the rules of the UI language
When sorted by name, the system SHALL order **tournaments** case-insensitively by the collation rules of the current UI language, and equal names by date, newest first from A to Z. The opposite direction SHALL reverse every key.

#### Scenario: Editions of one tournament
- **GIVEN** a tournament "Amber Open" took place in 2025 and in 2026
- **WHEN** the visitor sorts the tournament overview by name from A to Z
- **THEN** the 2026 edition is listed before the 2025 edition

#### Scenario: Name sort follows the current UI language
- **GIVEN** tournaments "Chrpa Open" and "Hvozd Cup" exist
- **WHEN** a visitor sorts the tournament overview by name in Czech
- **THEN** "Hvozd Cup" is listed before "Chrpa Open"
- **BUT** in English "Chrpa Open" is listed before "Hvozd Cup"

### Requirement: Visitor can filter tournaments by host country
The system SHALL offer a single-select Country filter in the **filters panel**, opened by the **filters button** above the table. Its first option SHALL be "All", which is the default. Its other options SHALL show a flag with the country name in the current UI language, and SHALL offer the **host countries** of existing **tournaments** and the one that is applied. An **applied filter** SHALL be shown as a chip that removes it.

#### Scenario: Filtering by one host country
- **GIVEN** tournaments in Czechia, Germany, and Poland exist
- **WHEN** the visitor chooses the country Poland in the filters panel and activates Apply
- **THEN** only tournaments in Poland are listed
- **AND** a chip with the Polish flag and "Poland" is shown

#### Scenario: Only host countries of existing tournaments are offered
- **GIVEN** no tournament in France exists
- **WHEN** the visitor opens the Country filter in the filters panel
- **THEN** the options are All and the host countries of existing tournaments, each with its flag
- **AND** France is not offered

#### Scenario: Removing the host country filter
- **GIVEN** the visitor has applied the country Poland
- **WHEN** the visitor removes the "Poland" chip
- **THEN** tournaments in every host country are listed
- **AND** no chips are shown

### Requirement: Tournament overview is paginated with a fixed page size
The system SHALL show the filtered and sorted **tournaments** 25 per page, with a summary of which ones are shown out of the filtered total. It SHALL show page links only when there is more than one page.

#### Scenario: Going to the next page of tournaments
- **GIVEN** 30 tournaments exist
- **AND** the visitor is on page 1, where the summary reads "Showing 1–25 of 30"
- **WHEN** the visitor goes to the next page
- **THEN** 5 tournaments are listed
- **AND** the summary reads "Showing 26–30 of 30"

#### Scenario: Tournaments that fit on one page
- **GIVEN** 30 tournaments exist, 3 of them in Hungary
- **WHEN** the visitor filters by the country Hungary
- **THEN** the summary reads "Showing 1–3 of 3"
- **AND** no page links are shown

### Requirement: Changing the tournament view returns to the first page
The system SHALL return to page 1 whenever the **visitor** changes the sort or the filter.

#### Scenario: Tournament view change resets the page
- **GIVEN** the visitor is on page 2 of the tournament overview
- **WHEN** the visitor <changes the view>
- **THEN** page 1 is shown

Examples:

| changes the view |
| --- |
| sorts by the other column |
| reverses the sort direction |
| applies a filter |

### Requirement: Tournament view changes keep the visitor oriented
After the **visitor** applies or removes a **filter**, the system SHALL return focus to the **filters button** and announce the result politely once the new **tournaments** are shown. After a page change it SHALL scroll to the top of the table, move focus to the table's caption, and announce the new summary politely.

#### Scenario: Filtering tournaments announces the result
- **GIVEN** 30 tournaments exist, 3 of them in Hungary
- **WHEN** the visitor applies the country Hungary
- **THEN** focus is on the Filters button
- **AND** "Showing 1–3 of 3" is announced politely to screen readers

#### Scenario: Changing the page of tournaments
- **GIVEN** 30 tournaments exist
- **AND** the visitor has scrolled to the pagination below the table on page 1
- **WHEN** the visitor goes to the next page
- **THEN** the top of the table is in view
- **AND** focus is on the table's caption
- **AND** "Showing 26–30 of 30" is announced politely to screen readers

### Requirement: The tournament view is kept in the URL
The system SHALL keep the sorted column, the direction, the **filter**, and the page in the URL search params, so a view can be shared, reloaded, and walked through with back and forward. Default values SHALL be left out of the URL. Invalid values SHALL fall back to their defaults, and a page beyond the last page SHALL fall back to page 1.

#### Scenario: Shared link opens the same tournaments
- **GIVEN** a visitor has filtered by the country Czechia and sorted by name from Z to A
- **WHEN** another visitor opens the same URL
- **THEN** they see only tournaments in Czechia, sorted by name from Z to A

#### Scenario: Default tournament view has a clean URL
- **GIVEN** a visitor has sorted the tournament overview by name
- **WHEN** the visitor activates the Date column header
- **THEN** the URL is `/tournaments` with no search params

#### Scenario: Going back to the previous tournament view
- **GIVEN** a visitor has sorted the tournament overview by name
- **WHEN** the visitor goes back in the browser
- **THEN** the tournaments are sorted by date, newest first

#### Scenario: Invalid tournament URL values fall back to the defaults
- **GIVEN** 30 tournaments exist
- **WHEN** a visitor opens `/tournaments?<search params>`
- **THEN** the tournament overview shows <outcome>

Examples:

| search params | outcome |
| --- | --- |
| `page=9` | page 1 |
| `country=XX` | tournaments in every host country |
| `sort=venue` | tournaments sorted by date |
| `direction=up` | the newest tournament first |

### Requirement: Tournament overview shows loading, error, and empty states
The system SHALL show a loading state while **tournaments** are being fetched. If fetching fails, it SHALL show an error message with a Retry action. If no **tournaments** exist, it SHALL show "No tournaments yet". If **tournaments** exist but none match the **filter**, it SHALL show "No tournaments match the selected filters" and keep the **applied filter** shown.

#### Scenario: Tournaments are loading
- **GIVEN** tournaments are still being fetched
- **WHEN** a visitor opens the tournament overview
- **THEN** a loading state is shown in place of the table

#### Scenario: Retry after tournaments fail to load
- **GIVEN** the tournament overview shows "Tournaments couldn't be loaded." with a Retry action
- **AND** the tournaments can now be fetched
- **WHEN** the visitor activates Retry
- **THEN** the tournaments are listed

#### Scenario: No tournaments exist
- **GIVEN** no tournaments exist
- **WHEN** a visitor opens the tournament overview
- **THEN** "No tournaments yet" is shown
- **AND** no pagination is shown

#### Scenario: No tournaments match the filter
- **GIVEN** no tournament in France exists
- **WHEN** a visitor opens a link to the tournament overview filtered by the country France
- **THEN** "No tournaments match the selected filters" is shown
- **AND** a chip with the French flag and "France" is shown

### Requirement: Tournament overview is translated into every supported UI language
The system SHALL show all **tournament overview** text, dates and country names included, in each of the six supported UI languages.

#### Scenario: Tournament text and dates follow the UI language
- **GIVEN** the active UI language is <language>
- **AND** a tournament "Amber Open" from 12 to 13 September 2026 exists
- **WHEN** a visitor opens the tournament overview
- **THEN** the heading, the column headers, and the Filters button are shown in <language>
- **AND** the Date column shows <date> for "Amber Open"

Examples:

| language | date |
| --- | --- |
| English | September 2026 |
| Czech | září 2026 |
| German | September 2026 |
| Polish | wrzesień 2026 |
| Dutch | september 2026 |
| Hungarian | 2026. szeptember |
