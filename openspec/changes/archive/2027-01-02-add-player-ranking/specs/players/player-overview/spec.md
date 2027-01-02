## ADDED Requirements

### Requirement: Points come from recent tournaments
The system SHALL show as a **player**'s **points** the sum of the **points** of their **tournament results** in the **tournaments** that count. A **tournament** SHALL count when it started before today, started no more than three years ago, and is one of the two latest started **tournaments** of its **tournament series** that have results. Which **tournaments** count SHALL be the same for every **player**.

#### Scenario: Points of several tournaments are added up
- **GIVEN** a player gained 100 points in Amber Open 2025 and 80 points in Amber Open 2026
- **AND** has no other results
- **WHEN** a visitor opens the player overview
- **THEN** the player's points are 180

#### Scenario: Tournament more than three years ago adds no points
- **GIVEN** a player's only result is from a tournament that started more than three years ago
- **WHEN** a visitor opens the player overview
- **THEN** the player's points are 0

#### Scenario: Only the two latest tournaments of a series count
- **GIVEN** the series Willow Open took place in 2024, 2025 and 2026, all within the last three years
- **AND** a player has results in all three and in no other tournament
- **WHEN** a visitor opens the player overview
- **THEN** the player's points are those of 2025 and 2026 added up

#### Scenario: Differently named tournaments of one series count together
- **GIVEN** the series Willow Open holds "Willow Open" of 2024 and 2025 and "Willow Ricochet Open" of 2026, all within the last three years
- **AND** a player has a result only in "Willow Open" of 2024
- **WHEN** a visitor opens the player overview
- **THEN** the player's points are 0

#### Scenario: Missing the latest tournament brings no older one back
- **GIVEN** the series Willow Open took place in 2024, 2025 and 2026, all within the last three years
- **AND** a player has results only in those of 2024 and 2025
- **WHEN** a visitor opens the player overview
- **THEN** the player's points are those of 2025 only

#### Scenario: Started tournament without results changes no points
- **GIVEN** the tournaments of the series Willow Open of 2025 and of August 2026 have results
- **AND** the one of October 2026 has started but has no results yet
- **WHEN** a visitor opens the player overview
- **THEN** the points from 2025 and August 2026 still count

### Requirement: Players are ranked by points
The system SHALL give **rank** 1 to the **player** with the most **points** among all **players**. **Players** with equal **points** SHALL share a **rank**, and the next **rank** SHALL skip as many numbers as **players** shared it beyond the first. A **player** without a result in a **tournament** that counts SHALL have no **rank**, shown as a dash that assistive technology reads as "No rank" in the current UI language, and 0 **points**. **Filters** SHALL NOT change a **player**'s **rank**.

#### Scenario: Most points rank first
- **GIVEN** a player has more points than every other player
- **WHEN** a visitor opens the player overview
- **THEN** that player's rank is 1

#### Scenario: Equal points share a rank
- **GIVEN** the third and the fourth best player have the same points
- **WHEN** a visitor opens the player overview
- **THEN** both have rank 3
- **AND** the next player has rank 5

#### Scenario: Player without a counted result has no rank
- **GIVEN** a player has no result in any tournament that counts
- **WHEN** a visitor opens the player overview
- **THEN** the player's rank is shown as a dash that a screen reader reads as "No rank"
- **AND** the player's points are 0

#### Scenario: Filters keep the rank
- **GIVEN** the best player with nationality FR has rank 3 among all players
- **WHEN** the visitor filters by the nationality France
- **THEN** that player's rank is still 3

### Requirement: Players are listed by rank by default
The system SHALL list **players** by **rank**, ascending, until the **visitor** chooses another order. In an order by **rank** or **points**, in either direction, **players** with equal **points** SHALL follow each other by surname, ascending, and **players** without a **rank** SHALL come after all others, by surname, ascending.

#### Scenario: Default order is by rank
- **GIVEN** players with ranks 1, 2 and 3 exist
- **WHEN** a visitor opens the player overview
- **THEN** they are listed in the order 1, 2, 3
- **AND** the Rank header reports `aria-sort="ascending"`

#### Scenario: Equal points are ordered by surname
- **GIVEN** two players with the same points exist
- **WHEN** a visitor opens the player overview
- **THEN** the one whose surname comes first is listed first

#### Scenario: Players without a rank come last
- **GIVEN** players with and without a rank exist
- **WHEN** the visitor sorts the players by <order>
- **THEN** every player without a rank is listed after all players with one

Examples:

| order |
| --- |
| rank ascending |
| rank descending |
| points descending |
| points ascending |

### Requirement: Visitor can sort players by surname
The system SHALL let the **visitor** sort **players** by surname, in both directions. Sorting SHALL be case-insensitive and follow the collation rules of the current UI language. It SHALL ignore the **surname prefix**, then break ties by first name, then by **surname suffix**, with no **surname suffix** first when ascending. Descending order SHALL reverse every key.

#### Scenario: Ascending order by surname
- **GIVEN** players with the surnames "Wagner", "Bakker", and "Nagy" exist
- **WHEN** the visitor sorts the players by surname
- **THEN** the players are listed in the order Bakker, Nagy, Wagner

#### Scenario: Surname prefix is ignored when sorting
- **GIVEN** players "Anna Bakker", "Pieter de Vries", and "Jan Novák" exist
- **WHEN** the visitor sorts the players by surname
- **THEN** the players are listed in the order Bakker, Novák, de Vries

#### Scenario: Sorting ignores letter case
- **GIVEN** players with the surnames "MacDonald" and "Macbeth" exist
- **WHEN** the visitor sorts the players by surname
- **THEN** "Macbeth" is listed before "MacDonald"

#### Scenario: Sorting follows the current UI language
- **GIVEN** players with the surnames "Horák" and "Chládek" exist
- **WHEN** a visitor sorts the players by surname in Czech
- **THEN** "Horák" is listed before "Chládek"
- **BUT** in English "Chládek" is listed before "Horák"

#### Scenario: Shared surname is ordered by first name
- **GIVEN** players "Petra Szabó" and "Anna Szabó" exist
- **WHEN** the visitor sorts the players by surname
- **THEN** Anna Szabó is listed before Petra Szabó

#### Scenario: Same name is ordered by surname suffix
- **GIVEN** players "Tomáš Kovář sr.", "Tomáš Kovář jr.", and "Tomáš Kovář" exist
- **WHEN** the visitor sorts the players by surname
- **THEN** they are listed in the order "Kovář", "Kovář jr.", "Kovář sr."

#### Scenario: Descending order reverses every key
- **GIVEN** players "Anna Bakker", "Tomáš Kovář", "Tomáš Kovář jr.", and "Pieter de Vries" exist
- **WHEN** the visitor sorts the Surname column descending
- **THEN** the players are listed in the order de Vries, Kovář jr., Kovář, Bakker

### Requirement: Column headers sort the players and announce the direction
The system SHALL let the **visitor** sort by **rank**, surname or **points** by activating that column's header. A column the list isn't sorted by SHALL start ascending for **rank** and surname, and descending for **points**. Activating the header of the sorted column SHALL reverse the direction. The header of the sorted column SHALL show the direction visually and expose it to assistive technology through `aria-sort`, and no other header SHALL have `aria-sort`.

#### Scenario: Sorting by another column
- **GIVEN** the player overview is sorted by <sorted column>
- **WHEN** the visitor activates the <activated column> column header
- **THEN** the players are sorted by <activated column>, <direction>
- **AND** the <activated column> header shows the direction and reports it through `aria-sort`
- **AND** no other header reports `aria-sort`

Examples:

| sorted column | activated column | direction |
| --- | --- | --- |
| Rank | Surname | ascending |
| Rank | Points | descending |
| Surname | Rank | ascending |

#### Scenario: Reversing the sorted column
- **GIVEN** the player overview is sorted by <column>, <direction>
- **WHEN** the visitor activates the <column> column header
- **THEN** the players are sorted by <column>, <reversed direction>
- **AND** the <column> header reports the reversed direction through `aria-sort`

Examples:

| column | direction | reversed direction |
| --- | --- | --- |
| Rank | ascending | descending |
| Surname | ascending | descending |
| Surname | descending | ascending |
| Points | descending | ascending |

### Requirement: Names share one column on a narrow screen
Below 744px the system SHALL leave out the First name column and show the first name below the surname in the Surname column.

#### Scenario: First name shown below the surname
- **GIVEN** a player "Jana Nováková" exists
- **WHEN** a visitor opens the player overview with a viewport 320px wide
- **THEN** the table has the columns Rank, Surname, Nationality, and Points
- **AND** the Surname column shows "Nováková" with "Jana" below it

## MODIFIED Requirements

### Requirement: Player overview lists every player in a table
The system SHALL show the **player overview** at `/players` as a table with the columns Rank, Surname, First name, **Nationality** and Points, in this order, where "Names share one column on a narrow screen" leaves out First name below 744px. The Surname column SHALL show the full surname as `[surname prefix] surname [surname suffix]`, leaving out any part a **player** does not have. The table SHALL be used at every viewport width from 320px upward, and the page SHALL NOT scroll horizontally.

#### Scenario: Players shown with surname, first name, and nationality
- **GIVEN** a player "Jana Nováková" with nationality CZ exists
- **WHEN** a visitor opens the player overview with a viewport at least 744px wide
- **THEN** the table has the columns Rank, Surname, First name, Nationality, and Points, in this order
- **AND** a row shows her rank, "Nováková", "Jana", the Czech flag, and her points

#### Scenario: Surname shown with its prefix and suffix
- **GIVEN** a player "Pieter de Vries" with surname prefix "de" exists
- **AND** a player "Tomáš Kovář" with surname suffix "jr." exists
- **WHEN** a visitor opens the player overview
- **THEN** the Surname column shows "de Vries" for Pieter
- **AND** the Surname column shows "Kovář jr." for Tomáš

#### Scenario: Table kept on a phone
- **GIVEN** players exist
- **WHEN** a visitor opens the player overview with a viewport 320px wide
- **THEN** the players are shown in a table with their rank, name, nationality, and points
- **AND** the page does not scroll horizontally

#### Scenario: Table kept on a phone with a long unbroken name
- **GIVEN** a player whose first name and surname are each over 40 letters long, with no space or hyphen
- **WHEN** a visitor opens the player overview with a viewport 320px wide
- **THEN** the player is shown in the table
- **AND** the page does not scroll horizontally

### Requirement: Changing the view returns to the first page
The system SHALL return to page 1 whenever the **visitor** applies filters, removes an **applied filter**, uses Clear all filters, or changes the sorted column or the sort direction. Each of these SHALL be one step in the browser history.

#### Scenario: View change resets the page
- **GIVEN** the visitor is on page 2 of the player overview
- **WHEN** the visitor <changes the view>
- **THEN** page 1 is shown

Examples:

| changes the view |
| --- |
| applies filters |
| removes an applied filter |
| uses Clear all filters |
| sorts by another column |
| switches the sort direction |

#### Scenario: Applying two filters is one history step
- **GIVEN** the player overview showed every player
- **AND** the visitor has applied the nationality Poland and the sex Male in one Apply
- **WHEN** the visitor goes back in the browser
- **THEN** every player is listed again

### Requirement: The view is kept in the URL
The system SHALL keep the sorted column, the sort direction, the filters, and the page (`page`) in the URL search params, so a view can be shared, reloaded, and walked through with back and forward. Default values SHALL be left out of the URL. Invalid values SHALL fall back to their defaults, unknown params SHALL be ignored, and a `page` beyond the last page SHALL fall back to page 1.

#### Scenario: Shared link opens the same view
- **GIVEN** 40 female players exist
- **AND** a visitor has filtered by the sex Female, sorted by surname descending, and gone to page 2
- **WHEN** another visitor opens the same URL
- **THEN** they see female players sorted by surname descending
- **AND** the summary reads "Showing 26–40 of 40"

#### Scenario: Reload keeps the view
- **GIVEN** a visitor has filtered by the sex Male
- **WHEN** the visitor reloads the page
- **THEN** the player overview is still filtered by the sex Male

#### Scenario: Back and forward walk through views
- **GIVEN** a visitor has gone from page 1 to page 2
- **WHEN** the visitor goes back in the browser
- **THEN** page 1 is shown
- **AND** going forward shows page 2 again

#### Scenario: Default view has a clean URL
- **GIVEN** a visitor has filtered by the sex Female
- **WHEN** the visitor removes the sex chip
- **THEN** the URL is `/players` with no search params

#### Scenario: Invalid URL values fall back to the defaults
- **GIVEN** 100 players exist
- **WHEN** a visitor opens `/players?<search params>`
- **THEN** the player overview shows <outcome>

Examples:

| search params | outcome |
| --- | --- |
| `pageSize=50` | 25 players per page |
| `page=abc` | page 1 |
| `page=9` | page 1 |
| an unknown nationality code | players of every nationality |
| an unknown sex | players of both sexes |
| an unknown sorted column | players sorted by rank, ascending |
| an unknown sort direction | players sorted by rank, ascending |

## REMOVED Requirements

### Requirement: Players are sorted by surname
**Reason**: The surname is no longer the default order, but one of three the **visitor** can choose.

**Migration**: "Visitor can sort players by surname" keeps every sorting rule, and "Players are listed by rank by default" states the new default.

### Requirement: Surname column header toggles and announces the sort direction
**Reason**: Three columns can be sorted now, not only the surname.

**Migration**: "Column headers sort the players and announce the direction" covers all three.
