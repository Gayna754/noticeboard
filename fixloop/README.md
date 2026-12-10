# FixLoop

**FixLoop helps support teams connect repeated customer reports to existing engineering work, prepare a useful handoff, and keep a human in control of every link and response.**

## What works in this starter

- A polished sample-mode demo with realistic sample tickets and deterministic text-similarity matching.
- A Jira/ Jira Service Management issue panel scaffold using Atlassian Forge. In Jira, it reads the current issue and surfaces other recent bugs from the same project.
- Vercel serverless endpoints for an optional Groq summary and Supabase storage of links an agent explicitly approves, plus aggregate event counts.
- Prompt-design notes for FirstPrompt and a pitch deck brief ready to copy into Canva.
- The demo can be explored without API keys. The deployable Forge app requires an Atlassian developer site and Forge CLI.

## The five requested tools

| Tool | Role |
| --- | --- |
| FirstPrompt.build | Learn/refine the safety-focused prompt in `FIRSTPROMPT_WORKFLOW.md`; no runtime integration is available. |
| Groq | Optional server-side summaries from redacted ticket text. |
| Supabase | Optional storage for agent-approved issue links and aggregate triage event counts; ticket bodies are not stored. |
| Vercel | Host the demo and `/api/triage` endpoint. |
| Canva | Build the pitch deck using `CANVA_PITCH_BRIEF.md`. |

Atlassian Forge is the contest-required app platform. FixLoop keeps its Jira app path separate from the public demo hosting.

## Run the demo locally

Requires Node.js 20 or newer and npm.

```powershell
cd path\to\fixloop
npm install
npm run dev
```

Open the local URL printed by Vite. The sample UI and matching need no keys. The optional AI button returns a local demo summary unless the Vercel API has been deployed with a Groq key.

## Deploy the demo to Vercel

1. Push the `fixloop` directory as its own GitHub repository, or import the directory as the Vercel project root.
2. Set the project root to `fixloop`, framework preset to Vite, build command to `npm run vercel-build`, and output directory to `static/fixloop`.
3. Deploy. The project includes `api/triage.js` as the optional Vercel function.
4. To enable AI, add `GROQ_API_KEY` in Vercel Project Settings → Environment Variables. Keep it server-side.
5. To enable approved-link and aggregate event storage, create a Supabase project, run `supabase/schema.sql`, and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel. Never put the service role key in client code.

Without the optional keys, matching and summaries remain local/demo behavior.

## Set up the Jira Forge app

1. Install the current Forge CLI using Atlassian's official setup instructions and authenticate with an Atlassian developer account.
2. Run `forge register` from this folder; the CLI registers the app and writes its ID into the manifest.
3. Run `npm install`, then `npm run build` to create `static/fixloop`.
4. Run `forge deploy`, then `forge install` and choose your Jira site.
5. Open a Jira issue in the installed site and select the FixLoop issue panel.

Forge CLI and Atlassian account access are required for the live Jira installation; they are not bundled in this starter. Check the current Forge docs for any CLI/manifest changes before deployment.

## Privacy and responsible use

- Suggestions are candidates, not confirmed duplicates.
- Agents choose what to link; the app does not send messages or create Jira issues automatically.
- The optional AI route redacts simple email addresses and phone numbers before sending summaries to Groq. Review any AI output before use.
- Supabase records an issue key, related issue key, match count, and timestamp in this prototype; configure access and retention before a real deployment.
- Use synthetic data for a public demo.

## Hackathon story

See `CANVA_PITCH_BRIEF.md` and `FIRSTPROMPT_WORKFLOW.md` for presentation and prompt-planning material. Replace the demo screenshots and claims with your own verified result after testing in a Jira site.
