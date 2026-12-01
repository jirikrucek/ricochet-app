## ADDED Requirements

### Requirement: Floating panels animate when they open and close
The system SHALL open and close its **popover**, its select list and its tooltip with a short fade and zoom, and SHALL NOT make them appear or disappear at once. A floating panel that is closing SHALL stay shown until its exit animation ends.

Feature: Overlay motion
Rule: Opening a floating panel runs an entrance animation

#### Scenario: Filters popover animates when it opens
- **GIVEN** a visitor is on the player overview with a viewport 1000px wide
- **AND** the visitor has not asked for reduced motion
- **WHEN** the visitor opens the filters panel
- **THEN** the filters panel runs an entrance animation

#### Scenario: Select list animates when it opens
- **GIVEN** a visitor is on the player overview with a viewport 1000px wide
- **AND** the visitor has not asked for reduced motion
- **AND** the visitor has opened the filters panel
- **WHEN** the visitor opens the nationality filter
- **THEN** the list of nationalities runs an entrance animation

#### Scenario: Tooltip animates when it opens
- **GIVEN** a visitor is on the player overview
- **AND** the visitor has not asked for reduced motion
- **AND** a player with nationality HU exists
- **WHEN** the visitor focuses that player's flag
- **THEN** the tooltip runs an entrance animation

#### Scenario: Floating panel animates when it closes
- **GIVEN** a visitor is on the player overview with a viewport 1000px wide
- **AND** the visitor has not asked for reduced motion
- **AND** the visitor has opened the filters panel
- **WHEN** the visitor presses Escape
- **THEN** the filters panel runs an exit animation
- **AND** the filters panel is closed when that animation ends

### Requirement: Floating panels do not animate for a visitor who prefers reduced motion
The system SHALL open and close its **popover**, its select list and its tooltip without motion when the **visitor**'s device asks for reduced motion.

#### Scenario: Filters popover opens without motion
- **GIVEN** a visitor is on the player overview with a viewport 1000px wide
- **AND** the visitor's device asks for reduced motion
- **WHEN** the visitor opens the filters panel
- **THEN** the filters panel is shown with no animation

#### Scenario: Select list and tooltip appear without motion
- **GIVEN** a visitor is on the player overview with a viewport 1000px wide
- **AND** the visitor's device asks for reduced motion
- **AND** a player with nationality HU exists
- **WHEN** the visitor opens the nationality filter in the filters panel
- **AND** the visitor focuses that player's flag
- **THEN** the list of nationalities and the tooltip are shown with no animation
