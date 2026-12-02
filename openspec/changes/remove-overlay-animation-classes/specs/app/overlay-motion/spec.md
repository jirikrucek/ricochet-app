## ADDED Requirements

### Requirement: Floating panels open and close without animation
The system SHALL show and hide its **popover**, its tooltip and its select list at once, and SHALL NOT fade, zoom or slide them in or out.

Feature: Overlay motion
Rule: A floating panel runs no entrance animation

#### Scenario: Filters popover opens without animation
- **GIVEN** a visitor is on the player overview with a viewport 1280px wide
- **WHEN** the visitor opens the filters panel
- **THEN** the filters panel is shown with no animation

#### Scenario: Tooltip appears without animation
- **GIVEN** a visitor is on the player overview with a viewport 1280px wide
- **AND** a player with nationality HU exists
- **WHEN** the visitor focuses that player's flag
- **THEN** the tooltip is shown with no animation

#### Scenario: Select list opens without animation
- **GIVEN** a visitor is on the player overview with a viewport 1280px wide
- **WHEN** the visitor opens the language select
- **THEN** the list of languages is shown with no animation
