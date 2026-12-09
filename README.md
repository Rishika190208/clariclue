# ClariClue

**Turn confusing notices into clear next steps.**

ClariClue turns dense notices into readable, evidence-backed checklists. The name combines clarity with a clue about what to do next. **ScholarBridge** is the student mode for scholarships, placements, internships, competitions, and education notices; Community mode is for public-service notices.

## Deploy on Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FRishika190208%2Fclariclue&project-name=clariclue)

Import the public GitHub repository, then add these Vercel environment variables before deploying:

- `GEMINI_API_KEY` — your Google AI Studio key (mark as a secret)
- `SECRET_KEY` — a long random value used to sign login sessions
- `COOKIE_SECURE` — `true`
- `CLARICLUE_DB_PATH` — `/tmp/clariclue.sqlite3`

Vercel detects the Flask `app` in `main.py`. The demo SQLite database uses temporary serverless storage; accounts can reset after a cold start. Use a managed database for persistent accounts.

## MVP features

- Paste unstructured notices, forwarded messages, or OCR text with broken formatting.
- Dictate a notice with browser voice-to-text, then review and correct the transcript before analysis.
- Upload up to 5 photos (PNG, JPG, WEBP), PDFs, or UTF-8 text files (TXT, MD); Gemini transcribes photos/PDFs for structured review.
- Choose Student / ScholarBridge or General mode. Student Opportunity Fit can compare supported rules for study level, course, graduation year, CGPA, backlogs, marks, and family income.
- Use the separate source-based demonstration kit in [demo_samples](demo_samples/README.md), which includes public notice text, official PDFs, an image, and spoken audio narrations.
- Choose Student or Community interests in the welcome setup; choices stay in the current browser and no account is required.
- Ask Gemini for a structured summary, deadline, audience, checklist, and evidence quotes.
- Check every factual quote against the exact notice text on the server. Unsupported or missing quotes are marked for review.
- Compare student-provided study details with supported opportunity criteria; missing details are called out and no eligibility guarantee is made.
- Show a deadline countdown and download a calendar reminder only when the date has a matching source quote.
- Explain in English or Hindi while keeping the original evidence quote visible.

Voice transcription uses the browser's Web Speech API when supported. The app receives the transcript as text; browser speech recognition may use the browser's speech service. Photo/PDF text is extracted by Gemini and factual quotes are checked against that extraction. Review both kinds of transcription against the original before relying on details. Uploads are processed in the request and are not stored by the app. Image/PDF uploads require a Gemini API key; the included text examples also work in demo mode.

ClariClue now includes a secure sign-in flow, responsive multi-page workspace, opportunity map with official source links, searchable listings, saved action plans, checklist progress, deadline reminders, student matching profile, voice capture, and photo/PDF/text/audio uploads. The separate, source-based demonstration files are in [demo_samples](demo_samples/README.md). It does not decide eligibility, verify that an issuer is legitimate, or replace the original notice.

## Run locally

1. Install Python 3.10+.
2. Create and activate a virtual environment.
3. Install dependencies with: pip install -r requirements.txt
4. Copy .env.example to .env and set GEMINI_API_KEY (optional for demo mode).
5. Run: python main.py
6. Open http://localhost:8080.

The app loads GEMINI_API_KEY and GEMINI_MODEL from a local .env file or the server environment. Notice text is sent to Google Gemini for analysis when a Gemini key is configured; ClariClue does not store analysis inputs on the server; saved action plans and profile preferences stay in the current browser. Never put the API key in browser code or commit it.

## Deploy to Render

This repository includes a Render Blueprint in render.yaml. Create a new Blueprint in Render and connect this GitHub repository. During setup, enter GEMINI_API_KEY as a secret; do not add it to this repository. The Blueprint uses the Free web-service plan and checks the /healthz endpoint.

Free Render web services sleep after inactivity and wake when a visitor returns. The app is not deleted when it sleeps.

## Deploy to Google Cloud Run

Set up your Google Cloud project and billing, enable Cloud Run and Cloud Build APIs, create a Secret Manager secret named GEMINI_API_KEY, and grant the Cloud Run service identity access to it. Then, from this directory, run:

gcloud run deploy clariclue --source . --region asia-south2 --set-env-vars GEMINI_MODEL=gemini-3.1-flash-lite --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:1 --allow-unauthenticated

## Verification design

Gemini is asked to return an exact supporting quote for each factual detail. The backend normalizes whitespace and letter case, then checks that the quote occurs in the notice text. A matching quote is labeled **Quote found**; a missing or mismatched quote is labeled **Needs review**. This checks that the quote exists, not that it proves the AI's statement, so users review the pairing and confirm details before using the checklist.







## Walkthrough video

[Download the 25-second landscape ClariClue walkthrough](demo_samples/ClariClue-Walkthrough.mp4). This is an illustrative product walkthrough; dashboard metrics are mock demo values.

