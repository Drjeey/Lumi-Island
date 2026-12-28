# Lumi funding plan (template)

Fill in every `____`. No figures here are invented: the only numbers below are the ones already public in the README (the smallest mobile money amounts). Once filled in, copy the target and progress into `SUPPORT.md`.

## 1. Yearly costs

| Cost | Per year | Source of the figure |
|---|---|---|
| Code-signing certificate (or Azure Trusted Signing subscription) | ____ | quote from the provider |
| Domain and website hosting, if any | ____ | |
| AI keys for testing (Gemini, Claude, OpenAI) | ____ | your billing pages |
| Test devices or Windows licences | ____ | |
| Mobile money and withdrawal fees (as a % of what comes in) | ____ % | operator tariff |
| Your time: hours per month × your hourly rate | ____ | |
| **Total** | **____** | |

## 2. Funding target

- **First goal: code-signing.** Target = the certificate cost above + fees = ____. This is the clearest thing to ask for, because every user sees the "unknown publisher" warning.
- **Second goal: running costs** (section 1 without your time) = ____ per year.
- **Third goal: time.** ____ per month buys ____ hours of work on Lumi.

## 3. Suggested amounts

Keep these as suggestions, above the smallest amounts.

| Level | Kenya (M-Pesa) | Uganda (Mobile Money) | What to say it covers |
|---|---|---|---|
| Smallest | 500 KES (already public) | 10,000 UGX (already public) | "A thank-you" |
| Middle | ____ KES | ____ UGX | e.g. "a day of the signing certificate" once you know the cost |
| Large | ____ KES | ____ UGX | e.g. "a month of AI test keys" |
| Sponsor (company) | ____ per month | ____ per month | Name and logo in the README, if they want |

Rule of thumb: middle ≈ total yearly cost ÷ 365 × 30 (a month), large ≈ ÷ 12. Check the numbers against what people in your users' countries can comfortably give.

## 4. How money is used (publish this split)

| Share | Use |
|---|---|
| ____ % | Code-signing until it is paid for, then running costs |
| ____ % | Development time |
| ____ % | Reserve for fees and price changes |

Each quarter, post a short note in a GitHub Discussion or the README: money in, money spent, what it paid for. Do not name supporters without asking.

## 5. Channels

| Channel | Status | What you need to do |
|---|---|---|
| M-Pesa and Mobile Money numbers | Live, in README, SUPPORT.md and the app | Nothing |
| `.github/FUNDING.yml` | Live, links to the README | Nothing; add more lines below when ready |
| GitHub Sponsors | **Not set up** (`Drjeey` has no listing) | Apply at github.com/sponsors. Needs a supported country for payouts and a bank or Stripe Connect account; check whether Uganda is supported at the time you apply. If not, see below. |
| Ko-fi, Buy Me a Coffee, Open Collective, Liberapay | Not set up | Alternatives that may pay out where Sponsors cannot. Check each one's payout countries (PayPal or Stripe) before choosing. After signing up, add e.g. `ko_fi: yourname` to FUNDING.yml. |

Do not connect any payment account to the app itself. The app only shows numbers to copy and links to open; it never handles money.

## 6. Finding sponsors and early supporters

1. **Launch post** (Reddit r/windows, r/productivity, Hacker News "Show HN", X/Twitter, LinkedIn, Kenyan and Ugandan tech groups): one line on what Lumi does, the video, the free download, and one line on support.
2. **Thank-you in releases**: list supporters who agree, in the release notes.
3. **Companies whose products Lumi connects to** (AI tools, developer tools): a short email pointing to the Claude Code and Codex agent features and the user count once you have one.
4. **Local tech hubs and student groups** in Kampala and Nairobi: focus sessions, quizzes and recall cards are useful for students.
5. Never promise features, timelines or perks for money.
