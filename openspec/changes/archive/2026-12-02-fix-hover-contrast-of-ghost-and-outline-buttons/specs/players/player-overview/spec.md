## ADDED Requirements

### Requirement: Hovered controls keep their text readable
The system SHALL keep the text of a hovered **player overview** control at a contrast of at least 4.5:1 against its hover fill. A hovered page link, and a hovered Retry button, SHALL use the light hover fill of the design system, not its gray text colour.

#### Scenario: Hovered page link keeps readable text
- **GIVEN** more players exist than fit on one page
- **AND** the visitor has opened the player overview
- **WHEN** the visitor hovers the Next page link
- **THEN** the link has the light hover fill
- **AND** its text has a contrast of at least 4.5:1 against that fill

#### Scenario: Hovered Retry button keeps readable text
- **GIVEN** loading the players has failed
- **AND** the player overview shows the Retry button
- **WHEN** the visitor hovers the Retry button
- **THEN** the button has the light hover fill
- **AND** its text has a contrast of at least 4.5:1 against that fill
