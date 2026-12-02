## ADDED Requirements

### Requirement: A page that fails to render shows a translated fallback
The system SHALL replace the page with a fallback screen when a route fails to render. The fallback SHALL show a title, a description and a **Reload page** button, all in the language the interface is shown in, and the failure SHALL be reported once to error monitoring.

#### Scenario: A render error shows the fallback and is reported
- **GIVEN** a **visitor** whose interface is shown in Czech
- **WHEN** a page fails to render
- **THEN** the fallback is shown in Czech, with the title "Něco se pokazilo" and a "Obnovit stránku" button
- **AND** the failure is reported to error monitoring once
