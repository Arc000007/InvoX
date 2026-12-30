<div align="center">

# InvoX

**Invoice financing in Indian languages**

[Explore the marketplace](https://invox-iota.vercel.app/) · [Hear the Marathi assistant](https://raw.githubusercontent.com/Arc000007/InvoX/main/docs/invox-marathi-live.wav) · [Run locally](#run-locally)

</div>

InvoX helps small businesses present unpaid invoices for financing and gives lenders a way to review the request in their preferred language. The original figures stay visible beside the translation, so a reviewer can check the amount, annual rate and repayment term before making a decision.

![InvoX showing the original financing request alongside its Marathi summary](docs/home.png)

[Product tour](#product-tour) · [System architecture](#system-architecture) · [Data model](#data-model) · [Language services](#language-services) · [Verification](#verification) · [Deployment](#deployment)

## Product tour

### One invoice, two amounts

Pawar Auto Components in Pune has issued an invoice for **₹1,95,880**. The business wants to access **₹1,56,704** before the buyer pays. InvoX shows these amounts separately because the requested financing covers only 80% of the invoice.

| Invoice value | Financing requested | Maximum annual rate | Repayment term |
| ---: | ---: | ---: | ---: |
| ₹1,95,880 | ₹1,56,704 | 15% | 90 days |

The example is fully funded. Its progress indicator reaches 100% when commitments cover ₹1,56,704. The 15% ceiling applies on an annual basis. The repayment term is 90 days.

1. Open the [public preview](https://invox-iota.vercel.app/) and choose **Try lender demo**.
2. Search for **Pune**, select **Pawar Auto Components** and open **Review terms**.
3. Choose **मराठी**. Compare the English and Marathi summaries, then switch to another of the 22 recorded translations.
4. Return to the marketplace and filter by **Open** to see listings still accepting commitments in the sample dataset.

![Financing terms and language controls on a marketplace listing](docs/terms.png)

### Three perspectives on the same transaction

| Supplier | Lender | Administrator |
| :---: | :---: | :---: |
| ![Supplier dashboard](docs/business.png) | ![Lender dashboard](docs/lender.png) | ![Administration dashboard](docs/admin.png) |
| Track invoices, requested capital and repayment activity. | Compare listings, review terms and monitor portfolio exposure. | Inspect platform activity, verification records and aggregate usage. |

The public preview uses synthetic accounts and invoices. It supports browsing and language demonstrations. Registration, profile changes, financing commitments, payments and messaging writes are disabled. Use sample documents only.

<details>
<summary>Marketplace, sign-in and mobile layouts</summary>

![Sign-in and demo accounts](docs/login.png)

![Marketplace listing cards and funding progress](docs/marketplace.png)

| Mobile home | Marketplace | Terms |
| :---: | :---: | :---: |
| ![Home](docs/mobile.png) | ![Listings](docs/marketplace-mobile.png) | ![Terms](docs/terms-mobile.png) |

Choose Light, Dark or System in the top bar. The browser remembers the preference.

</details>

## System architecture

InvoX has a Next.js and React 19 web client and a FastAPI backend. The same frontend can run against two API entry points. The hosted preview exposes a restricted set of routes. A separate development server includes the writable financing workflows.

```mermaid
flowchart TB
    B(["Browser"])
    subgraph Web[" "]
        UI["Vercel · Next.js 16"]
        T["22 saved translations"]
        P["API proxy"]
        UI --> T
        UI --> P
    end
    subgraph API[" "]
        A["Render · FastAPI"]
        R["Marketplace and dashboards"]
        V["Voice access and quota"]
        D[("Demo records")]
        L[("Usage ledger")]
        A --> R --> D
        A --> V --> L
    end
    S(["Sarvam Voice Agents"])
    B -->|HTTPS| UI
    P -->|/api| A
    V -->|Sign session| S
    B <-->|Secure audio stream| S
    style Web fill:#f0f9ff,stroke:#7dd3fc,color:#0c4a6e
    style API fill:#f5f3ff,stroke:#c4b5fd,color:#4c1d95
    classDef client fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    classDef service fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    classDef data fill:#ccfbf1,stroke:#0d9488,color:#134e4a
    class B,UI,P client
    class A,R,V,S service
    class T,D,L data
```

### How requests travel

**Listing review.** The browser calls the same-origin API. [Next.js rewrites](frontend/next.config.ts) forward the request to Render. [FastAPI](backend/demo.py) checks the session and route permissions before reading the sample database. For the matching Pune listing, the [language component](frontend/src/components/ListingLanguage.tsx) loads [recorded results](frontend/src/data/pune.json) locally. Switching languages makes no translation request.

**Live voice.** The backend authorizes the session. The browser streams audio directly to the voice provider after receiving a signed URL. The provider key stays on the server.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant I as InvoX API
    participant S as Sarvam Voice Agents
    B->>I: Login token + private voice code
    Note right of I: Check access and quota
    alt Blocked
        I-->>B: Deny session
    else Allowed
        I->>S: Sign session with server key
        S-->>I: Signed connection URL
        I-->>B: Session URL (no-store)
        B->>S: Microphone audio over WSS
        S-->>B: Audio and transcript
    end
```

The [voice client](frontend/src/components/VoiceAgent.tsx) stops the session after 50 seconds in the tab. A browser timer cannot enforce a provider billing limit.

### Runtime boundaries

| Component | Hosted preview | Development API |
| --- | --- | --- |
| Entry point | [demo.py](backend/demo.py) | [main.py](backend/main.py) |
| Accounts | Seeded demo users with simplified login | Registration, login and configurable email challenges |
| Writes | Restricted route list and selected language actions | Invoice, marketplace, repayment, messaging and administration routes |
| Storage | Temporary SQLite databases and session keys reset on restart | Local SQLite database and uploaded files |
| Language services | Recorded results, simulations and gated live voice | Mock by default, configurable provider access |

## Data model

The [SQLAlchemy models](backend/models.py) separate the commercial invoice from the financing request. A listing references one invoice through a unique foreign key. Multiple lenders can participate through separate investment records.

```mermaid
erDiagram
    Vendor ||--o{ Invoice : issues
    Invoice ||--o{ InvoiceItem : contains
    Invoice ||--o| MarketplaceListing : backs
    MarketplaceListing ||--o{ FractionalInvestment : receives
    Lender ||--o{ FractionalInvestment : commits
    MarketplaceListing ||--o{ RepaymentSchedule : schedules
    RepaymentSchedule o|--o{ Payment : records
    MarketplaceListing ||--o| FactoringAgreement : documents
```

In the development API, a supplier records an invoice and its line items. A marketplace listing defines the capital requested and financing terms. Commitments track each lender’s participation. Agreements, scheduled repayments and payment records capture subsequent activity. Verification reports and activity logs provide context for review.

The financial workflows are prototypes. Sample identity checks, credit scores and payment records do not establish verified identity, credit approval or settlement.

## Language services

Eleven Sarvam products were exercised in live integration tests using synthetic data. The table describes the test evidence. Public visitors can replay the translation and voice examples without provider credentials.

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

### Document and operations tools

Open **AI tools** and try the [sample invoice](docs/sample-invoice.pdf). The expected values are SAMPLE-42, Sample Tools and ₹12,500. A missing due date needs human review. The simulated extractor returns fixed fields for every file.

![Document review, voice support and language tools](docs/tools.png)

<details>
<summary>Provider inputs and review steps</summary>

- **Search and dictation.** Saaras converts a short spoken query to English search text. Dictate produces an editable note. Review the transcript before using it.
- **Term review.** Translation uses the requested amount, annual rate and repayment days. Transliteration provides a Latin-script reading. Bulbul produces speech. Prism screens support questions before the 105B model receives the listing figures.
- **Document extraction.** The live route accepts PNG, JPEG or PDF up to 5 MB and three pages. Extracted fields require review before use.
- **Content Studio.** A live editor job uses a fixed onboarding clip and the Ishita voice preset with cloning disabled. Check an existing job before retrying. Review and export the Hindi track manually in the editor.
- **Cowork.** The administrator brief sends a UTC date and aggregate listing counts. Individual invoices are excluded.

See the [provider routes](backend/routes/sarvam.py) and [usage accounting](backend/services/usage.py) for implementation details.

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

## Run locally

Use Python 3.12, Node.js 22 and npm. Start in the repository root. These commands are for macOS or Linux.

### Local preview without provider credentials

From a fresh checkout, install dependencies once and run the local launcher.

```sh
python3.12 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
(cd frontend && npm ci)
./preview.sh
```

Open the local preview at `http://127.0.0.1:3210` after the checks pass. The launcher uses ports 3210 and 18374. Press Ctrl+C to stop. It builds in a temporary directory and starts a separate API with fresh SQLite records and session keys. Sign in again after restarting. The launcher forces mock mode even if a live key exists. Do not use real files or account details.

### Docker Desktop preview

Start Docker Desktop. From the repository root run `./start-docker.sh` and open the Docker preview at `http://127.0.0.1:3211`. The native server on 3210 can keep running. No private settings file or API key is needed. Only the frontend binds a local port. The backend runs on an internal network with disposable sample records.

The launcher uses a separate local BuildKit builder called `invox-local` and packages fresh runtime layers to avoid damaged Docker Desktop image layers. Initial builds download public dependencies. Subsequent starts can use `docker compose up --no-build -d --wait`. Stop with `docker compose down`. Restarting the backend resets accounts and sessions.

Run `./verify-docker.sh` with the backend Python environment installed as above, or set `PYTHON` to a Python executable with httpx. It checks container health and isolation, the frontend assets, five demo accounts, role restrictions, mock responses and usage. It never sends a provider request.

### Separate development environment

Use this only for engineering and later opt-in provider tests. Keep it private. It exposes the writable platform routes. Skip dependency installation if already completed.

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

Open localhost:3000 at `http://localhost:3000` and choose **Try lender demo**. Use localhost or HTTPS for microphone access. If the API is running on a different port, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` to the API base URL including `/api`.

## Deployment

The [Render blueprint](render.yaml) starts the [backend container](backend/Dockerfile) with one instance. The [frontend](frontend/package.json) deploys from the `frontend` directory on Vercel. The two deployments communicate through the Next.js API rewrite.

| Location | Configuration |
| --- | --- |
| Vercel | Set `NEXT_PUBLIC_DEMO=1`, `NEXT_PUBLIC_API_URL=/api` and `DEMO_BACKEND` to the HTTPS backend origin without a trailing slash. Rebuild after changing these values. |
| Render | Use `/health` for the service check. Keep general language tools in mock mode. An authenticated `/api/sarvam/status` request reports voice availability separately. |
| Optional hosted voice | Set `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_APP_ID`, `SARVAM_VOICE_KEY` and a random `INVOX_VOICE_CODE` of at least 24 characters on Render. Remove the code and restart to disable hosted voice. |
| Private development | Follow [backend/.env.example](backend/.env.example). Enable `SARVAM_MODE=live` only with a server-side `SARVAM_API_KEY`. Cowork also needs `COWORK_URL` and `COWORK_TOKEN`. |

### Security and operating limits

- Keep credentials in backend environment settings. Never place secrets in `NEXT_PUBLIC_*`, screenshots, client bundles or tracked files.
- The [usage ledger](backend/services/usage.py) reserves estimated cost before metered requests. Failed attempts can count toward the estimate. Eligible responses are cached per user for 15 minutes within one process.
- Configure `SARVAM_USER_LIMIT`, `SARVAM_DAILY_LIMIT` and `SARVAM_TOTAL_LIMIT` for local estimates. Preview restarts reset the ledger. Enforce spending limits with the provider.
- Before processing real financial data, replace shared demo accounts with individual identities, audit authorization on every writable route, move records and usage controls to durable storage, and validate payment and identity integrations independently.

## Verification

| Check | How to reproduce |
| --- | --- |
| Backend | From `backend` with the virtual environment active, run `python -m unittest test_login test_sarvam`. Tests cover login challenges, mock provider responses, usage limits and private voice access. |
| Web client | From `frontend`, run `npm run build` for the production build and TypeScript checks. |
| Container preview | Run `./verify-docker.sh` from the repository root to check health, isolation, demo roles and simulated responses. |
| Translation accuracy | Compare [all 22 results](docs/live-invoice-translations.json) with the English source. Automated checks cover the figures. Native-speaker review is still needed for phrasing. |
| Voice accuracy | [Listen to the recorded session](#marathi-voice-test) and compare the transcript with the Pune listing. Replaying the file consumes no provider credits. |

[Back to InvoX](#invox)
