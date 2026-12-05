## MODIFIED Requirements

### Requirement: Player overview shows loading, error, and empty states
The system SHALL show a loading state while **players** are being fetched. If fetching fails, it SHALL show an error message with a Retry action. If no **players** exist, it SHALL show "No players yet". If **players** exist but none match the filters, it SHALL show "No players match the selected filters", and the **applied filters** with Clear all filters SHALL stay shown beside the **filters button**.

#### Scenario: Loading
- **GIVEN** players are still being fetched
- **WHEN** a visitor opens the player overview
- **THEN** a loading state is shown in place of the table

#### Scenario: Fetching fails
- **GIVEN** the player data cannot be fetched
- **WHEN** a visitor opens the player overview
- **THEN** an error message with a Retry action is shown

#### Scenario: Retry after a failure
- **GIVEN** the player overview shows the error message
- **AND** the player data can now be fetched
- **WHEN** the visitor activates Retry
- **THEN** the players are listed

#### Scenario: No players exist
- **GIVEN** no players exist
- **WHEN** a visitor opens the player overview
- **THEN** "No players yet" is shown
- **AND** no pagination is shown

#### Scenario: No players match the filters
- **GIVEN** no female players with nationality GB exist
- **WHEN** the visitor applies the nationality United Kingdom and the sex Female
- **THEN** "No players match the selected filters" is shown
- **AND** chips for the nationality United Kingdom and the sex Female are shown with Clear all filters

#### Scenario: Clearing filters from the no-match state
- **GIVEN** the visitor has applied the nationality United Kingdom and the sex Female, which matches no players
- **WHEN** the visitor activates Clear all filters
- **THEN** both filters return to "All"
- **AND** players of every nationality and sex are listed on page 1

