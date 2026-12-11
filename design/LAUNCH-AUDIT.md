# Launch audit: Lumi Island (11 Dec 2026)

Status: **stage 2 done: fixes, policies and 1.3.0 build.** Decisions from the user: launch **1.3.0** tonight; contact through **GitHub issues only**; **Uganda** law, **Jeremy Kasule**; funding plan as a **template with blanks**.

## Bug and fix log

| Issue | Severity | Root cause | Fix | Verified |
|---|---|---|---|---|
| About page said nothing is sent anywhere except weather and AI chat, but Gmail, Calendar, Microsoft voices, currency rates, Google speech and AI text tools also go online | **High** (misleading privacy claim) | Note written before those features existed | Rewrote the note to list every outside service | Native check reads the new text: PASS |
| No privacy policy, terms or security policy | **High** | Never written | PRIVACY.md, TERMS.md, SECURITY.md, CONTRIBUTING.md, SUPPORT.md, linked from README and from the app's About and Support pages | Links present and only open fixed GitHub addresses: native PASS, unit test PASS |
| First policy draft said uninstalling can remove your data | Medium | Assumed; the installer keeps the data folder and keys | Policy now says uninstall keeps data and explains how to remove it | Checked against `installer/LumiIsland.iss` |
| `frame-src` named twice in `ui/app.html` security policy | Low | Room change added `'self'` without removing `'none'` | Removed the duplicate | Room still opens: native PASS |
| Support wording could read as buying something | Low | No wording either way | "A gift, not a purchase: it unlocks nothing" in app, README, SUPPORT.md, TERMS.md | Native check reads it: PASS |
| Version still 1.2.0 | Blocker for a 1.3.0 launch | | 1.3.0 in `lumi/config.py` and installer script | Build below |

## 1.3.0 build

`installer/Output/LumiIsland-Setup-1.3.0.exe`, 64,253,108 bytes, SHA-256 `41775bf5088473be51c8b28cf7a30e6ec21a88beb6319b62126f24744367124d`. `tests/verify_packaged_release.py` passed; the room is inside the package; the built app started with a throwaway profile and was still running after 10 seconds, then was closed. Not yet installed on your PC, not committed, not published.

## Not done, and why

- **Dependency vulnerability scan:** `pip-audit` is not installed. The bundled packages are recent (e.g. certifi 2026.11.20, cryptography 51.0.1, requests 2.34.2). Run `pip install pip-audit` then `pip-audit -r requirements.txt` after launch.
- **Gmail with a real account, live AI, microphone, Outlook:** need your accounts and keys; tests never use them.
- **Code-signing:** needs a paid certificate.
- **Mobile and tablet layouts:** not applicable; Lumi is a Windows desktop app.
- **Uninstall option to delete your data:** post-launch.

## Launch checklist

### 1. Must do before midnight

| Task | Priority | Time | Who |
|---|---|---|---|
| Install the 1.3.0 installer on your PC and use it for 10 minutes: room, focus, snacks, Gmail page, About links | P0 | 15 min | You |
| Approve committing, pushing, merging to `main` (the policy links in the app point at `main`) | P0 | 10 min | You, then me |
| Approve publishing the `v1.3.0` release with the installer and its SHA-256 | P0 | 10 min | You, then me |
| Turn on private vulnerability reporting (repo Settings → Security), so SECURITY.md's button works | P0 | 2 min | You, or me with your go-ahead |

### 2. Should do before launch

| Task | Priority | Time |
|---|---|---|
| Fill in `design/FUNDING-PLAN.md` and copy the target into SUPPORT.md | P1 | 30 min |
| Apply for GitHub Sponsors, or open a Ko-fi / Buy Me a Coffee page, and add it to `.github/FUNDING.yml` | P1 | 20 min |
| Add a private contact email to PRIVACY.md and TERMS.md | P1 | 5 min |
| Add a homepage link and topics (`ai-pet`, `dynamic-island`, `productivity`) to the GitHub repo | P2 | 5 min |
| Run `pip-audit` | P2 | 15 min |

### 3. After launch

| Task | Priority | Time |
|---|---|---|
| Legal review of PRIVACY.md and TERMS.md; check whether you must register with Uganda's Personal Data Protection Office | P1 | 1 to 2 weeks |
| Code-signing certificate | P1 | depends on funding |
| Uninstaller option to delete data and saved keys | P2 | 2 hours |
| Room's 3D Lumi to match the island skin | P3 | 1 day |
| A crash report the user can choose to send (would need a privacy policy update) | P3 | 1 day |
| Quarterly funding transparency note | P3 | 30 min each |

## What the product actually is

The prompt was written for a web app with accounts, a database and a server. Lumi is not that, so several checks do not apply. Lumi is:

- **A Windows desktop app**: Python 3.13 with pywebview on WebView2, UI in `ui/`, entry `island7.py`, installed by an Inno Setup installer (`installer/`).
- **No accounts, no sign-up, no login, no server and no database run by you.** Everything is stored on the user's PC in JSON files under Lumi's data folder. API keys and the Gmail app password are kept in Windows Credential Manager (`keyring`).
- **No analytics or telemetry.** Nothing reports usage back to you.
- **Outside services, used only when the user turns on the feature:** the AI provider they choose (Google Gemini, Anthropic, OpenAI, or local Ollama); Google speech recognition for voice; Microsoft Edge voices for speech; Open-Meteo for weather; Frankfurter for currency rates; Gmail over IMAP (sender and subject of unread mail); a Google Calendar private iCal link; Claude Code and Codex running on the same PC.
- **Distribution:** GitHub releases on `Drjeey/Lumi-Island` (public). `v1.2.0` is already published as Latest.

So "auth, sessions, roles, SQL injection, CORS, rate limiting, database backups, mobile and tablet layouts" do not apply. The equivalents that do apply are: what the app's pages can call in Python, the local approval endpoint, how keys are stored, and what is sent to outside services.

## Baseline (measured, not assumed)

| Check | Result |
|---|---|
| Python unit tests (46) | Pass |
| Node tests (6) | Pass |
| Secret patterns in tracked files (API keys, tokens, private keys) | None found |
| Private files tracked (config.json, notes, focus log, room.json, logs) | None, all in `.gitignore` |
| Outside text put into pages (emails, AI replies, agent sessions, file names) | Escaped or set as plain text everywhere checked |
| Page security policy | Set on both windows; outside scripts and connections blocked |
| Bridge from pages to Python | Guarded against other sites (`lumi/bridge.py`) |
| Local approval endpoint for Claude Code | 127.0.0.1 only, random port, secret token compared safely |
| GitHub Sponsors | Not set up for `Drjeey` (no listing) |
| `.github/FUNDING.yml` | Present, points to the README's mobile money section |
| LICENSE | MIT, © 2026 Jeremy Kasule |
| SECURITY.md, PRIVACY, TERMS, CONTRIBUTING, SUPPORT.md | Missing |

## Findings so far

| # | Issue | Severity | Notes |
|---|---|---|---|
| 1 | About 23 changed and 30 new files sit uncommitted on `release-1.1.1`: the new single window, Gmail, deadlines, quiz, recall cards, snacks, island redesign, Lumi's room. Not in any build, never installed and run as a packaged app, Gmail never tested with a real account. | **High if launched tonight** | Launching 1.2.0 (already released and tested) avoids this. |
| 2 | No privacy policy. The app sends data to outside services when features are on. | **High** | Needed before a public launch. Draft from the real data flows above. |
| 3 | No terms of use. | Medium | MIT covers the code; terms cover the AI and agent features. |
| 4 | No SECURITY.md, so no private way to report a vulnerability. | Medium | |
| 5 | The installer is not code-signed, so Windows SmartScreen warns. | Medium | Known; README says donations help pay for signing. Cannot be fixed tonight. |
| 6 | `ui/app.html` security policy names `frame-src` twice (`'self'` and `'none'`). The first wins, so it works, but it is confusing. | Low | Uncommitted file. |
| 7 | Python packages other than two are not pinned, and no vulnerability scan has been run on them. | Low to Medium | Run `pip-audit` if allowed to install it. |

## Plan, in priority order

1. **Decide what launches tonight** (1.2.0 as released, or a new 1.3.0 with the uncommitted work). This decides most of the rest.
2. **Launch blockers:** privacy policy and terms (application-specific drafts, marked as not legally reviewed), SECURITY.md, CSP tidy-up, dependency scan. About 1.5 hours.
3. **If 1.3.0:** run every native check again, build the installer, install it under a throwaway profile, test the room and Gmail in the packaged app. About 2 to 3 hours, mostly the build.
4. **Support:** SUPPORT.md, README section links, FUNDING.yml, legal links in the app's About/Support page. GitHub Sponsors needs you to apply on github.com. About 45 minutes.
5. **Funding plan:** only from figures you give me. About 30 minutes.
6. **Final checklist and recommendation.**

## Needed from you

- Which version launches tonight.
- A public contact email for privacy and security reports, and the name to put on the policies (your name or a business).
- Governing law: Kenya, Uganda, or another country.
- The financial figures you mentioned. They are not in this session, and I will not invent them.
