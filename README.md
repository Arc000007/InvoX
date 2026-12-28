# InvoX

**Invoice financing in Indian languages**  
[Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon) · Open Initiative

A supplier in Pune has a ₹1,95,880 invoice and needs ₹1,56,704 in working capital. A lender reviewing that request can check the annual rate and repayment period in Marathi, switch to Latin letters or listen to the terms while comparing the original figures.

![InvoX home page with a Marathi invoice example](docs/home.png)

[Run locally](#run-locally) · [Demo walkthrough](#try-the-pune-listing) · [Sarvam integration](#how-sarvam-fits) · [Test coverage](#verification)

## Appearance and navigation

Use the sun, display or moon in the top bar to select **Light**, **System** or **Dark**. System follows your device and is the default. Your browser remembers an explicit selection across visits. On a phone, open the role menu to reach the other screens.

| Business overview | Lender portfolio | Platform overview |
| --- | --- | --- |
| ![Business dashboard](docs/business.png) | ![Lender dashboard](docs/lender.png) | ![Administration](docs/admin.png) |

## Try the Pune listing

1. On the home page, switch the sample between Marathi, Hindi, Tamil and English. These four examples are built in.
2. Choose **Try lender demo**. InvoX loads eight sample listings and signs you into a local demo account.
3. Type **Pune**, or use **Voice search** and say “पुणे” with a Sarvam key configured. The search field stays editable.
4. Select **Review terms** on Pawar Auto Components. Choose **मराठी** and **Read**. Check the requested amount, 15% maximum annual interest rate and 90-day term against the original listing.
5. With a key, try **Show in Latin letters** or **Get audio**. The Pune example is fully funded. Select **Open** in the marketplace to explore requests still accepting offers.

![The invoice marketplace with funding status, rates and terms](docs/marketplace.png)

The requested amount can be smaller than the invoice value. Funding progress uses the requested amount. In the Pune example, raising ₹1,56,704 covers the full request.

![A Marathi summary next to the original financing figures](docs/terms.png)

<details>
<summary>Sign-in and mobile previews</summary>

![Sign-in and demo account selection](docs/login.png)

| Home | Marketplace | Terms |
| --- | --- | --- |
| ![Marathi example](docs/mobile.png) | ![Mobile results](docs/marketplace-mobile.png) | ![Mobile terms](docs/terms-mobile.png) |

</details>

## How Sarvam fits

The hackathon work adds voice search, multilingual summaries and a new lender experience to the existing InvoX financing platform. The [browser controls](frontend/src/components/ListingLanguage.tsx) call [authenticated FastAPI routes](backend/routes/sarvam.py). The subscription key stays on the server.

| User action | Sarvam service | Input |
| --- | --- | --- |
| Search by voice | Saaras v3 in translation mode | Up to seven seconds of speech, returned as English search text |
| Read in another language | Sarvam Translate v1 | A sentence containing only the amount, maximum annual rate and repayment days |
| Read in Latin letters | Transliteration | The translated summary |
| Listen | Bulbul v3 | The summary in the selected language |

| Ask about the annual rate | Prism and Sarvam 105B via [Token Factory](https://docs.sarvam.ai/api/token-factory) | Prism screens support questions before the model receives listing figures |
| Draft a note | Dictate | Short recording, editable before copying |
| Review an invoice | [Document AI](https://docs.sarvam.ai/api/api-guides-tutorials/document-ai/how-to/extract) | PNG, JPEG or PDF up to 5 MB and three pages. No automatic submission |
| Ask for help | [Voice Agents](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) | User starts a browser call with a configured agent |
| Prepare a guide | Bulbul narration | Fixed English onboarding text |
| Dub the welcome clip | [Content Studio editor](https://docs.sarvam.ai/api-reference/creative-agents-dubbing/create-dub) | English to Hindi with the Ishita preset, voice cloning disabled |
| Preview a daily brief | [Cowork](https://docs.sarvam.ai/managed-agents/features/triggers) | Admin only. UTC date and aggregate listing counts |

### Try AI tools

Open **AI tools** after signing in. Upload a sample invoice, prepare the guide and preview voice support. In mock mode the extracted fields are fixtures unrelated to the file. Voice support is scripted and narration returns text only. Sign in as **Platform Admin** to preview the daily brief and view shared usage.

![AI tools in mock mode](docs/tools.png)

### Review a Hindi welcome clip

In **AI tools → Content Studio**, choose **Preview Hindi dub** to see a sample translation. No media is generated in mock mode.

In live mode, **Create paid editor job** makes a short Bulbul WAV, uploads it to signed storage and starts a Hindi dubbing job with editor access. The six-second cap limits estimated editor cost to ₹8 at the [starter rate](https://docs.sarvam.ai/api/getting-started/pricing), plus speech synthesis. Identical submissions reuse a successful job for 15 minutes within one server process. Check for an existing job before retrying after a timeout.

Use **Check last job** to see progress. Open Content Studio in Indus with the same account, locate the job by ID, review the Hindi track and export audio manually. Check the job again in InvoX to download the current export. Only the most recent successful submission ID per user is saved locally.

### Enable live calls later

Mock mode is the default. For a local test, use the variable names in [backend/.env.example](backend/.env.example). Set `SARVAM_API_KEY` and `SARVAM_MODE=live` in the private backend .env file, then restart FastAPI without shell overrides. Check the mode on AI tools before uploading data. Only use synthetic documents and recordings. Set `SARVAM_MODE=mock` to return to previews or `SARVAM_DISABLED=1` to pause the tools. Restart after changes.

- Voice Agents needs a deployed app and its organization, workspace and app IDs. Supply `SARVAM_VOICE_KEY` if the deployment uses a separate key.
- Cowork needs an HTTPS trigger URL and bearer token. Without these the brief remains a preview.
- For real email challenges configure both Gmail settings. Demo users bypass OTP. PAN format checks and sample verification results cannot establish identity.
- Local estimates default to ₹10 per user per UTC day, ₹25 across users per UTC day and ₹700 over the ledger lifetime. Repeated eligible requests reuse cached results for 15 minutes. Failed attempts count toward estimates. These limits do not enforce the provider balance. Check actual charges in Indus before raising them.

## Run locally

Use Python 3.12, Node.js 22 and npm. Start in the repository root. These commands are for macOS or Linux.

**1. Start FastAPI** in a fresh checkout.

```sh
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -c 'import secrets; print("JWT_SECRET_KEY=" + secrets.token_hex(32)); print("INVOX_PAY_SECRET=" + secrets.token_hex(32))' >> .env
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Generate the two local secrets once. Keep the key and secrets out of frontend settings.

**2. Start Next.js** in a second terminal from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and choose **Try lender demo**. Use localhost or HTTPS for microphone access. If the API is running on a different port, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` to the API base URL including `/api`.

## Verification

| Check | Command or scope |
| --- | --- |
| Backend | Run `python -m unittest test_login test_sarvam` in the activated backend environment. Sixteen tests cover email challenges, budget limits, mocked provider calls, invalid uploads, errors and local templates. |
| Frontend | Run `npm run build` in `frontend` for a production build and TypeScript checks. |
| Browser | Local Chrome checks at 1440 px and 390 px cover the original 21 routes in light and dark modes, including the document review entry screen. These checks cover rendered screens, not every transaction or form submission. |

The screenshots use local data. Live Sarvam output, pronunciation and microphone capture still need testing with a key.

## Demo boundaries

Run this prototype locally with synthetic records. Shared demo credentials, simulated verification and database seed/reset routes make this configuration unsuitable for public deployment. The language tools do not submit offers or transfer funds. Compare translations with the original figures before taking any action.
