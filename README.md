# Noticeboard

Noticeboard makes school announcements easier to understand. It extracts dates, locations, deadlines, and action items, then offers a checklist, copy button, and read-aloud. The responsive interface is plain HTML/CSS/JavaScript; the local server uses only Python's standard library.

## Run the demo

1. Install Node.js 18+ or Python 3.
2. From this folder, run `node server.js` (or `python server.py` if Python is installed).
3. Open <http://localhost:8000> and choose **Try a sample**.

Without an API key, the app uses a small, transparent pattern-matching demo. It is useful for showing the product flow but is not machine-learning AI and may miss details.

## Enable AI analysis

Set a Gemini API key in the server's environment, then restart it. Keep the key on the server; never put it in the HTML or a public repository.

PowerShell with Node.js:

```powershell
$env:GEMINI_API_KEY = "your-key"
node server.js
```

The server sends the pasted notice to Google's Gemini API (`gemini-3.5-flash-lite`) for structured extraction. The notice is not saved by this app. Remove student names, phone numbers, addresses, and other personal information before using AI mode. Check all results against the original notice.

To change the model, set `GEMINI_MODEL` before starting the server. The API key may incur usage charges under the provider's terms. The model default is the current Gemini 3.5 Flash-Lite model; check the provider's model page before a future submission.

## Before a public hackathon submission

- Publish the project in a public GitHub repository and include a working demo link.
- For a Node.js host, use `npm start` as the start command. Set `GEMINI_API_KEY` as a server-side secret, and leave `GEMINI_MODEL` at `gemini-3.5-flash-lite` unless you have verified another supported model.
- Record a 2–5 minute demo showing the sample notice, extracted details, checklist, and read-aloud.
- Add your team name and explain the limitations, privacy choices, and how AI outputs are checked.
- For a hosted version, use a server-side secret manager for the API key and review the AI provider's privacy terms.
- The sample project has a small per-minute AI request limit for demo use. Add stronger abuse protection before offering it to a large public audience.
