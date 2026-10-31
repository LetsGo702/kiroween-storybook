# Requirements: performance and release

WHEN loaded cold THE SYSTEM SHALL paint the title spread without a loading screen.
WHILE scrolling THE SYSTEM SHALL target 60 fps and SHALL drop to the low tier if the median moving frame
exceeds 25 ms.
WHEN deploying THE SYSTEM SHALL publish `site/` unchanged (no build) including `.kiro` in the repo.
