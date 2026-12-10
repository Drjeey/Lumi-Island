# Practical tools implementation plan

User authorized all ten practical functions on 8 December 2026. Preserve existing character, navigation and preferences. Work in the current app; no release/commit or external settings changes are authorized.

| Function | Integration and acceptance |
|---|---|
| Selected text | Optional shortcut captures a supported non-password UI Automation selection before opening Tools. Preview/edit text, choose explain/summarize/translate/rewrite, explicitly send to configured provider. Clipboard paste remains available for apps without selection support. |
| Screenshot help | User captures desktop into an in-memory preview, selects a region, and explicitly sends that region with a question to the configured image-capable model. No background capture or auto-upload. |
| Dictation | Optional hold shortcut or Start/Stop control records at most 60 seconds. Disclose transcription destination; preview and correct the result, then insert into the original app or copy. |
| Meetings | Optional local Outlook calendar connection reads upcoming meetings on request. Countdown and validated HTTPS Join link; no unattended joining. |
| Files | Picker or explicit drop imports bounded text/PDF/image data. Extract text locally, explain/summarize with configured AI, and preview a filename change before confirmation. |
| Workspaces | Named lists of selected apps/folders/HTTPS pages, preview before launch; no arbitrary shell script execution. |
| Calculations | Bounded AST arithmetic, percentage expressions, unit conversion, timezone conversion; explicit dated online exchange-rate lookup with source. Command bar integration. |
| Agent attention | Surface pending approvals/questions separately from working/done, answer supported Claude questions and return to supported terminal/resume workflow. No fabricated Codex question support. |
| Saved search | Search local note, reminders and explicitly saved snippets/tasks. Display source and allow opening/copying the result. |
| Recurring reminders | Daily, weekdays and weekly recurrence; pause/resume/skip, editable snooze. Preserve schedules across restart and advance missed dates without firing a backlog. |

Stages: (1) local data/calculation/recurrence foundation; (2) shared Tools UI and workspace/search/calendar flows; (3) selection/capture/files/AI; (4) dictation and agent attention; (5) integration/native QA and docs. Test pure data changes with temporary files, mock provider/network boundaries, then run the real UI. Record incomplete connections/hardware tests honestly.

## Implementation and validation

All five implementation stages have code in the existing app. `lumi/practical.py` contains bounded local storage/conversions; `desktop_tools.py` handles native helpers; `practical_api.py` connects them to `ui/toolbox.*`. Existing controller, command bar, reminders and permission hooks are extended incrementally. Dependencies added: pypdf for local PDF text extraction and tzdata for Windows timezone data. No new rendering dependencies.

Twenty Python tests and six JS character/geometry regression tests pass. Native Tools checks use the real pywebview window/bridge with isolated local preferences: all ten panels, calculations/timezones, snippet save/search/delete, workspace save/delete, recurring reminder pause/resume/remove, file preview, synthetic image cropping, agent state and question rendering. AI/transcription and launch boundaries are mocked in unit tests; synthetic cropping does not capture the user's screen.

Live acceptance remains for AI/image models, selected-text shortcut, microphone/transcription/insertion, desktop capture, classic Outlook and actual terminal/workspace launching. Manual appearance, keyboard/screen-reader and mixed-DPI checks also remain. The installer spec includes timezone assets, but a new installer has not been built. No external settings were modified or release published.

Supported limits: Outlook means configured classic Outlook on Windows, not an OAuth connection to every calendar. Claude question answers require reviewing/enabling the updated hook preview; there is no Codex question protocol here. PDFs extract text without OCR. Saved search copies results; it does not navigate into an external notes app. Native helper failures offer errors/copy fallbacks. These are initial integrated implementations, with real-device validation still required.
