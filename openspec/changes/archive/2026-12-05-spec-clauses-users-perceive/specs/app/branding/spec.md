## MODIFIED Requirements

### Requirement: Logo fits within the top nav bar at every viewport width
The system SHALL size the logo to fit fully inside the top nav bar at every viewport width from 320px upward. It SHALL never be clipped, overlap other nav items, or make the page scroll horizontally. At widths of 744px and above, the section links SHALL sit centred in the top nav bar and the language selector SHALL sit at its right end.

#### Scenario: Logo sits inside the nav bar at desktop width
- **GIVEN** a visitor is on any page with a viewport 1280px wide
- **WHEN** the top nav bar is shown
- **THEN** the whole logo is visible inside the nav bar
- **AND** the section links sit centred in the nav bar
- **AND** the language selector sits at the right end of the nav bar

#### Scenario: Logo fits beside the menu button on a phone
- **GIVEN** a visitor is on any page with a viewport 375px wide
- **WHEN** the top nav bar is shown
- **THEN** the whole logo is visible inside the nav bar, without overlapping the menu button
- **AND** the page does not scroll horizontally

#### Scenario: Logo fits on the narrowest supported phone
- **GIVEN** a visitor is on any page with a viewport 320px wide
- **WHEN** the top nav bar is shown
- **THEN** the whole logo is visible with its proportions intact
- **AND** the page does not scroll horizontally
