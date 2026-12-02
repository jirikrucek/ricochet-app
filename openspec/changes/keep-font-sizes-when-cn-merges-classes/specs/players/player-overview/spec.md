## ADDED Requirements

### Requirement: Filters panel keeps the type scale of the design system
The system SHALL show the text of the **filters panel** controls at the font sizes the design system's type scale gives them, not at the font size of their parent. The Apply button SHALL be shown at 14px.

#### Scenario: Apply button is shown at the body-sm size
- **GIVEN** players exist
- **AND** the **visitor** has opened the **filters panel**
- **WHEN** the visitor looks at the Apply button
- **THEN** the Apply button's font size is 14px
