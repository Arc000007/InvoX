# InvoX

**Invoice financing in Indian languages**  
[Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon) · Open Initiative

**[Open the live InvoX demo](https://invox-iota.vercel.app/)** · Choose **Try lender demo**, open Pawar Auto Components and switch between 22 recorded Sarvam translations.

A supplier in Pune has a ₹1,95,880 invoice and needs ₹1,56,704 in working capital. A lender reviewing that request can check the annual rate and repayment period in Marathi, switch to Latin letters or listen to the terms while comparing the original figures.

![InvoX home page with a Marathi invoice example](docs/home.png)

[Run locally](#run-locally) · [Demo walkthrough](#try-the-pune-listing) · [Sarvam integration](#how-sarvam-fits) · [Test coverage](#verification)

[Hear the Marathi Voice Agent](#marathi-voice-test) · [Compare all 22 translations](#live-invoice-translation-results)

## 11 Sarvam products verified live

These results come from provider tests with synthetic data. The public demo replays recorded translations and uses simulations for most tools. When configured, **AI tools → Voice support** offers a private live call. The demo code is separate from the Sarvam API key.

| Product | Verified result |
| --- | --- |
| Saaras | A spoken Marathi query produced searchable English text for the marketplace. |
| Mayura / Sarvam Translate | All [22 recorded translations](docs/live-invoice-translations.json) preserved the requested amount, rate and term. |
| Voice Agents | A live Marathi audio session returned the correct 15% maximum annual rate and 90-day term. |
| Sarvam 105B | Explained the Pune listing using the supplied rate and repayment period. |
| Token Factory | Served the 105B request through the chat completions API. |
| Sarvam Prism | Scored a technical support request at 0.918, above the 0.75 routing threshold. |
| Bulbul | Generated a 3.16-second speech sample. |
| Dictate | Transcribed a Marathi recording into editable text. |
| Document AI | Extracted SAMPLE-42, Sample Tools and ₹12,500 from the [sample invoice](docs/sample-invoice.pdf). |
| Content Studio | Completed an English-to-Hindi dubbing job in the editor. Export remains manual. |
| Cowork | Returned the expected daily brief with three open and five funded listings. |

### Marathi voice test

**[Listen to the live agent response](https://raw.githubusercontent.com/Arc000007/InvoX/main/docs/invox-marathi-live.wav)** · [WAV file](docs/invox-marathi-live.wav) · 31.85 seconds · No login or credits required

A demo vendor signed in through the [deployed InvoX site](https://invox-iota.vercel.app/tools). The Vercel API proxy reached the Render backend, which authorized a Sarvam Voice Agents session. We streamed a synthesized Marathi question about the Pawar Auto Components listing. The recording contains the agent’s audio only.

**Question** — पवार ऑटो कंपोनंट्सच्या इनव्हॉइसचा व्याजदर आणि परतफेडीचा कालावधी किती आहे? मराठीत सांगा.

**Agent transcript**

> बघा, पवार ऑटो कंपोनंट्स हे फक्त एक demonstration data आहे, म्हणजे उदाहरण आहे. यामध्ये annual interest rate १५ टक्के आहे आणि repayment period ९० दिवसांचा आहे. समजलं का तुम्हाला?

The answer matched both figures on the Pune listing, **15% annual interest** and **90 days**. The listing specifies a maximum rate. The agent omitted that qualifier in this response.

The test received 325 audio packets before the 34-second cutoff. It exercised the deployed API and live audio connection using recorded input. Browser microphone capture and speaker playback remain unverified.

## Judge walkthrough

Use the isolated preview below. Sign in with the account buttons. No credentials, paid services or external agent deployments are needed for the preview.

1. Choose **Try lender demo**. Search for Pune, open Pawar Auto Components and compare the Marathi summary with the listing. Ask what the annual rate means.
2. In **AI tools**, select the [synthetic invoice](docs/sample-invoice.pdf). Expect SAMPLE-42, Sample Tools and INR 12,500. The missing due date requires review. The mock returns fixed fields regardless of the upload.
3. Try **Preview Hindi dub**, **Prepare guide** and **Preview voice support** when available. These show scripted results. If you see **Start voice session**, live voice requires a private demo code and consumes provider credits. Voice search and dictation ask for microphone access and return fixed text. Check that estimated usage remains zero.
4. Choose a vendor from the login page to review invoices. Then choose Admin and preview the Cowork brief under **AI tools**. Only this role sees the aggregate brief.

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

## Live invoice translation results

Sarvam Translate (`sarvam-translate:v1`) translated the following synthetic invoice summary from English into all 22 scheduled Indian languages.

> The business requested INR 156704. The maximum annual interest rate is 15 percent. The repayment period is 90 days.

**Marathi** was the first live response. It preserves the requested ₹1,56,704, the maximum annual interest rate of 15% and the 90-day repayment period.

> व्यवसायाने INR 156704 ची मागणी केली. कमाल वार्षिक व्याज दर 15 टक्के आहे. परतफेडीचा कालावधी 90 दिवस आहे.

All 22 responses passed the automated check for the three invoice figures. Fluency and terminology across languages still need native-speaker review. The [saved API results](docs/live-invoice-translations.json) include the source text, model and individual checks.

<details>
<summary>Read all 22 translations</summary>

| Language | Live response |
| --- | --- |
| Marathi | व्यवसायाने INR 156704 ची मागणी केली. कमाल वार्षिक व्याज दर 15 टक्के आहे. परतफेडीचा कालावधी 90 दिवस आहे. |
| Assamese | ব্যৱসায়টোৱে 156704 টকা বিচাৰিছিল। সৰ্বোচ্চ বাৰ্ষিক সুতৰ হাৰ 15 শতাংশ। পৰিশোধৰ সময়সীমা 90 দিন। |
| Bengali | ব্যবসাটি 156704 ভারতীয় রুপি চেয়েছিল। সর্বোচ্চ বার্ষিক সুদের হার 15 শতাংশ। পরিশোধের সময়কাল 90 দিন। |
| Bodo | फालांगिया 156704 रां बिदोंमोन। बांसिन बोसोरारि सुदनि हारआ 15 जौखोन्दो। फिन होफिन्नायनि समआ 90 सान। |
| Dogri | कारोबारै आसेआ 156704 रुपये मंग्गे गे। बद्धोबद्ध सालाना ब्याज दर 15 परसेंट ऐ। परतियै भुगतान दी अवधि 90 दिन ऐ। |
| Gujarati | ધંધાએ INR 156704 ની માંગણી કરી. મહત્તમ વાર્ષિક વ્યાજ દર 15 ટકા છે. ચુકવણીનો સમયગાળો 90 દિવસ છે. |
| Hindi | व्यवसाय ने INR 156704 का अनुरोध किया। अधिकतम वार्षिक ब्याज दर 15 प्रतिशत है। पुनर्भुगतान की अवधि 90 दिन है। |
| Kannada | ವ್ಯಾಪಾರವು INR 156704 ಅನ್ನು ವಿನಂತಿಸಿದೆ. ಗರಿಷ್ಠ ವಾರ್ಷಿಕ ಬಡ್ಡಿ ದರವು 15 ಪ್ರತಿಶತ. ಮರುಪಾವತಿ ಅವಧಿ 90 ದಿನಗಳು. |
| Kashmiri | کاروبارَن کٔر 156704 رۄپیہِ منٛگہِ۔ ساروِی کھۄتہٕ زیٛادٕ سالانہٕ سوٗدٕچ شرح چھےٚ 15 فیٖصد۔ واپس ادایگی ہُنٛد وقت چھُ 90 دۄہ۔ |
| Konkani | वेवसायान 156704 भारतीय रुपयांची मागणी केली. चडांत चड वर्सुकी व्याज दर 15 टक्के आसा. परतफेड करपाचो काळ 90 दीस आसा. |
| Maithili | व्यवसाय INR 156704 केँ अनुरोध केलक। अधिकतम वार्षिक ब्याज दर 15 प्रतिशत अछि। भुगतान अवधि 90 दिन अछि। |
| Malayalam | സ്ഥാപനം 156704 രൂപ ആവശ്യപ്പെട്ടു. പരമാവധി വാർഷിക പലിശ നിരക്ക് 15 ശതമാനമാണ്. തിരിച്ചടവ് കാലാവധി 90 ദിവസമാണ്. |
| Manipuri | ꯂꯂꯣꯟ ꯏꯇꯤꯛ ꯑꯗꯨꯅ ꯏꯟꯗꯤꯌꯥ ꯂꯨꯄꯥ 156704 ꯄꯤꯅꯕ ꯍꯥꯏꯈꯤ꯫ ꯆꯍꯤꯒꯤ ꯑꯣꯏꯕ ꯈ꯭ꯋꯥꯏꯗꯒꯤ ꯋꯥꯡꯕ ꯁꯦꯟꯗꯣꯏꯒꯤ ꯆꯥꯡ ꯑꯁꯤ ꯆꯥꯗ 15ꯅꯤ꯫ ꯁꯦꯟ ꯊꯤꯕꯒꯤ ꯃꯇꯝ ꯑꯁꯤ ꯅꯨꯃꯤꯠ 90ꯅꯤ꯫ |
| Nepali | व्यवसायले INR 156704 अनुरोध गर्‍यो। अधिकतम वार्षिक ब्याज दर 15 प्रतिशत छ। भुक्तानी अवधि 90 दिन छ। |
| Odia | ବ୍ୟବସାୟ ପାଇଁ INR 156704 ଅନୁରୋଧ କରାଯାଇଥିଲା। ସର୍ବାଧିକ ବାର୍ଷିକ ସୁଧ ହାର 15 ପ୍ରତିଶତ ଅଟେ। ପରିଶୋଧ ଅବଧି 90 ଦିନ ଅଟେ। |
| Punjabi | ਕਾਰੋਬਾਰ ਨੇ 156704 ਰੁਪਏ ਦੀ ਮੰਗ ਕੀਤੀ। ਵੱਧ ਤੋਂ ਵੱਧ ਸਾਲਾਨਾ ਵਿਆਜ ਦਰ 15 ਪ੍ਰਤੀਸ਼ਤ ਹੈ। ਮੁੜ-ਭੁਗਤਾਨ ਦੀ ਮਿਆਦ 90 ਦਿਨ ਹੈ। |
| Sanskrit | व्यवसायः 156704 भारतीय रूप्यकाणि अयाचत। अधिकतमं वार्षिकं ब्याजं 15 प्रतिशतम् अस्ति। प्रतिदानकालः 90 दिवसाः। |
| Santali | ᱵᱮᱯᱟᱨ ᱫᱚ 156704 ᱴᱟᱠᱟ ᱠᱷᱚᱡ ᱞᱮᱱᱟ ᱾ ᱡᱚᱛᱚᱠᱷᱚᱱ ᱰᱷᱮᱨ ᱥᱮᱨᱢᱟᱠᱤᱭᱟᱹ ᱥᱩᱫᱽ ᱨᱮᱭᱟᱜ ᱦᱟᱨ ᱫᱚ 15 ᱥᱟᱭᱦᱤᱸᱥ ᱾ ᱨᱩᱣᱟᱹᱲ ᱨᱮᱭᱟᱜ ᱚᱠᱛᱚ ᱫᱚ 90 ᱢᱟᱦᱟ ᱾ |
| Sindhi | कारोबार 156704 INR जी दरख़्वास्त कई। वॾ में वॾ सालाना सूद जी शरह 15 सीकड़ो आहे। अदाइगीअ जो वक़्ति 90 ॾींहं आहे। |
| Tamil | வணிகம் INR 156704 கோரியது. அதிகபட்ச ஆண்டு வட்டி விகிதம் 15 சதவீதம். திருப்பிச் செலுத்தும் காலம் 90 நாட்கள். |
| Telugu | వ్యాపారం INR 156704 అభ్యర్థించింది. గరిష్ట వార్షిక వడ్డీ రేటు 15 శాతం. తిరిగి చెల్లించే కాలం 90 రోజులు. |
| Urdu | کاروبار نے 156704 INR کی درخواست کی۔ سالانہ شرح سود کی زیادہ سے زیادہ شرح 15 فیصد ہے۔ ادائیگی کی مدت 90 دن ہے۔ |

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

### Host private voice support on Render

Keep the general demo in mock mode. In the Render backend environment, set `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_APP_ID`, `SARVAM_VOICE_KEY` and a random `INVOX_VOICE_CODE` of at least 24 characters. Keep these settings out of Vercel and Git. Remove the code and restart to disable hosted voice. The web client stops after 50 seconds. The local usage ledger resets on restart, so enforce prepaid-only billing at the provider.

### Enable other live calls locally

Mock mode is the default. For a local test, use the variable names in [backend/.env.example](backend/.env.example). Set `SARVAM_API_KEY` and `SARVAM_MODE=live` in the private backend .env file, then restart FastAPI without shell overrides. Check the mode on AI tools before uploading data. Only use synthetic documents and recordings. Set `SARVAM_MODE=mock` to return to previews or `SARVAM_DISABLED=1` to pause the tools. Restart after changes.

- Voice Agents needs a deployed app and its organization, workspace and app IDs. Supply `SARVAM_VOICE_KEY` if the deployment uses a separate key.
- Cowork needs an HTTPS trigger URL and bearer token. Without these the brief remains a preview.
- For real email challenges configure both Gmail settings. Demo users bypass OTP. PAN format checks and sample verification results cannot establish identity.
- Local estimates default to ₹10 per user per UTC day, ₹25 across users per UTC day and ₹700 over the ledger lifetime. Repeated eligible requests reuse cached results for 15 minutes. Failed attempts count toward estimates. These limits do not enforce the provider balance. Check actual charges in Indus before raising them.

## Run locally

Use Python 3.12, Node.js 22 and npm. Start in the repository root. These commands are for macOS or Linux.

### Isolated hackathon preview

From a fresh checkout, install dependencies once and run the local launcher.

```sh
python3.12 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
(cd frontend && npm ci)
./preview.sh
```

Open [the local preview](http://127.0.0.1:3210) after the checks pass. The launcher uses ports 3210 and 18374. Press Ctrl+C to stop. It builds in a temporary directory and starts a separate API with fresh SQLite records and session keys. Sign in again after restarting. The launcher forces mock mode even if a live key exists. Do not use real files or account details.

### Docker Desktop preview

Start Docker Desktop. From the repository root run `./start-docker.sh` and open [the Docker preview](http://127.0.0.1:3211). The native server on 3210 can keep running. No private settings file or API key is needed. Only the frontend binds a local port. The backend runs on an internal network with disposable sample records.

The launcher uses a separate local BuildKit builder called `invox-local` and packages fresh runtime layers to avoid damaged Docker Desktop image layers. Initial builds download public dependencies. Subsequent starts can use `docker compose up --no-build -d --wait`. Stop with `docker compose down`. Restarting the backend resets accounts and sessions.

Run `./verify-docker.sh` with the backend Python environment installed as above, or set `PYTHON` to a Python executable with httpx. It checks container health and isolation, the frontend assets, five demo accounts, role restrictions, mock responses and usage. It never sends a provider request.

### Separate development environment

Use this only for engineering and later opt-in provider tests. Keep it private. It exposes the original mutable platform routes. Skip dependency installation if already completed.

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
| Backend | Run `python -m unittest test_login test_sarvam` in the activated backend environment. Seventeen tests cover email challenges, budget limits, mocked provider calls, invalid uploads, errors and local templates. |
| Frontend | Run `npm run build` in `frontend` for a production build and TypeScript checks. |
| Browser | Local Chrome checks at 1440 px and 390 px cover the original 21 routes in light and dark modes, including the document review entry screen. These checks cover rendered screens, not every transaction or form submission. |

The screenshots use local data. The translation results above came from live requests. The [Marathi voice test](#marathi-voice-test) documents the deployed audio session and its limits.

## Demo boundaries

The judging preview uses shared synthetic data. It allows sign-in, dashboard browsing and simulated AI. Registration, transaction submissions, identity verification, profile edits and messaging writes are disabled. Some original controls remain visible. No loans, transfers, identity checks or external agent runs occur. Only run locally. The development server is not a production financial service.
