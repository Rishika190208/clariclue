# ClariClue

**Turn confusing notices into clear, evidence-backed next steps.**

ClariClue is a Gemini-powered web app for students and the wider community. It takes messy notices from text, voice transcripts, photos, PDFs, or audio and organizes them into a summary, deadline, eligibility checks, evidence quotes, and a reviewable action checklist.

- **Latest public source:** https://github.com/Rishika190208/clariclue/tree/main
- **Latest source snapshot:** https://github.com/Rishika190208/clariclue/tree/cabaeecb232bdfb1ad8a9a90252ed97e02974608
- **Vercel demo:** the existing deployment is stale and must be redeployed from this repository before sharing.
- **Public source repository:** https://github.com/Rishika190208/clariclue
- **Walkthrough video:** [Narrated landscape demo](demo_samples/ClariClue-Narrated-Walkthrough.mp4)

## What it does

- Analyze pasted or forwarded text, browser voice transcripts, and up to five PDF, image, text, or audio files.
- Switch between ScholarBridge student opportunities and community notices.
- Use Gemini to extract summaries, deadlines, eligibility criteria, contacts, and next steps.
- Match factual details to exact quotes in the submitted notice. Unsupported quotes and unverified dates are flagged for review.
- Compare supported eligibility rules with optional student profile details. Results are comparisons, not eligibility decisions.
- Save action plans and profile preferences in the current browser, track checklist progress, and download a calendar reminder only when its date matches a quote.
- Browse the opportunity map and follow links to the issuing organization to confirm current terms.

## Safety and privacy

The app does not require account creation. Saved profiles, plans, and preferences remain in that browser's local storage. Submitted notices are sent to Gemini for analysis when `GEMINI_API_KEY` is configured; uploads are processed for the request and are not stored by this app. Never put an API key in frontend code or commit it to GitHub.

Quote matching confirms that a quote appears in the submitted text; it does not prove that the quote supports the AI's interpretation or that the issuer is legitimate. Transcribed voice, image, PDF, and audio content can contain recognition errors. Always check the original notice and its official source before sharing documents, paying fees, or acting on a deadline.

Voice capture uses the browser's Web Speech API when available and may use the browser's speech service. The app sends the resulting text for analysis. Uploaded images and PDFs, and audio files, require a Gemini API key. Without a key, the included text samples show a clearly marked preview rather than AI analysis.

## Run locally

1. Install Python 3.10 or newer and Node.js 20 or newer.
2. Create and activate a virtual environment.
3. Install application dependencies with `pip install -r requirements.txt`.
4. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` for live Gemini analysis. Never commit `.env`.
5. Run `python main.py` to start the development server.

## Quality checks

Install developer tools and run the automated suite:

```bash
pip install -r requirements-dev.txt
python -m pytest --cov=main --cov-report=term-missing
ruff check main.py tests
node --check static/app.js
```

GitHub Actions runs these checks for pushes and pull requests. Tests cover health and sample routes, quote and deadline verification, invalid request handling, upload validation, and cross-origin protections.

## Deployment

The current Vercel deployment has not been refreshed from this repository yet. Import `Rishika190208/clariclue` into Vercel (or connect it under Project Settings ? Git), select `main` as the production branch, set `GEMINI_API_KEY` as an environment variable, and deploy. Do not share the old Vercel build while it still shows the previous sign-in screen. The repository also includes a local `Procfile` for compatible Python hosts.

## Project alignment

This project addresses ?From Chaos to Action? by accepting unstructured, real-world notice inputs, using Gemini to structure them, checking evidence before surfacing dates and actions, and presenting the result in a responsive workspace. The app offers keyboard skip navigation, visible focus styling, touch-friendly controls, reduced-motion support, and browser security headers.
