## MODIFIED Requirements

### Requirement: Menu button is accessible and localized
The system SHALL give the menu button an accessible name in the active UI language and expose whether the menu is open or closed. While the menu is open, keyboard focus SHALL stay within it.

#### Scenario: Screen reader announces the menu button in English
- **GIVEN** the active UI language is English and the viewport is 375px wide
- **WHEN** a screen reader reaches the menu button
- **THEN** it announces a button with a name describing the menu (e.g. "Open menu") and that it is collapsed

#### Scenario: Menu button name follows the active language
- **GIVEN** the active UI language is Czech and the viewport is 375px wide
- **WHEN** a screen reader reaches the menu button
- **THEN** it announces the button's name in Czech

#### Scenario: Keyboard focus stays in the open menu
- **GIVEN** a keyboard visitor on a phone-width viewport has opened the menu
- **WHEN** the visitor tabs past the last item in the menu
- **THEN** focus moves back to the first focusable item in the menu, not to the page behind it
