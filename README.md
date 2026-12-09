# ClariClue

**Turn confusing notices into clear next steps.**

ClariClue turns dense notices into readable, evidence-backed checklists. The name combines clarity with a clue about what to do next. **ScholarBridge** is the student mode for scholarship, fee-waiver, and education notices; General mode is for public-service notices.

## MVP features

- Paste unstructured notices, forwarded messages, or OCR text with broken formatting.
- Dictate a notice with browser voice-to-text, then review and correct the transcript before analysis.
- Choose Student / ScholarBridge or General mode.
- Ask Gemini for a structured summary, deadline, audience, checklist, and evidence quotes.
- Check every factual quote against the exact notice text on the server. Unsupported or missing quotes are marked for review.
- Compare student-provided study details with supported scholarship criteria; missing details are called out and no eligibility guarantee is made.
- Show a deadline countdown and download a calendar reminder only when the date has a matching source quote.
- Explain in English or Hindi while keeping the original evidence quote visible.

Voice transcription uses the browser's Web Speech API when supported. The app receives the transcript as text; browser speech recognition may use the browser's speech service. Users should check the transcript against the original before relying on extracted details.
- Review and confirm the checklist before marking it ready.
- Try the included fictional scholarship notice in demo mode without an API key.

This MVP accepts pasted text. It does not decide eligibility, verify that an issuer is legitimate, or replace the original notice. The sample is fictional.

## Run locally

1. Install Python 3.10+.
2. Create and activate a virtual environment.
3. Install dependencies with: pip install -r requirements.txt
4. Copy .env.example to .env and set GEMINI_API_KEY (optional for demo mode).
5. Run: python main.py
6. Open http://localhost:8080.

The app loads GEMINI_API_KEY and GEMINI_MODEL from a local .env file or the server environment. Notice text is sent to Google Gemini for analysis when a Gemini key is configured; ClariClue does not store the text. Never put the API key in browser code or commit it.

## Deploy to Render

This repository includes a Render Blueprint in render.yaml. Create a new Blueprint in Render and connect this GitHub repository. During setup, enter GEMINI_API_KEY as a secret; do not add it to this repository. The Blueprint uses the Free web-service plan and checks the /healthz endpoint.

Free Render web services sleep after inactivity and wake when a visitor returns. The app is not deleted when it sleeps.

## Deploy to Google Cloud Run

Set up your Google Cloud project and billing, enable Cloud Run and Cloud Build APIs, create a Secret Manager secret named GEMINI_API_KEY, and grant the Cloud Run service identity access to it. Then, from this directory, run:

gcloud run deploy clariclue --source . --region asia-south2 --set-env-vars GEMINI_MODEL=gemini-3.1-flash-lite --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:1 --allow-unauthenticated

## Verification design

Gemini is asked to return an exact supporting quote for each factual detail. The backend normalizes whitespace and letter case, then checks that the quote occurs in the notice text. A matching quote is labeled **Quote found**; a missing or mismatched quote is labeled **Needs review**. This checks that the quote exists, not that it proves the AI's statement, so users review the pairing and confirm details before using the checklist.
