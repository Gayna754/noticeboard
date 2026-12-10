# FirstPrompt prompt-planning workflow

FirstPrompt is used here to learn and refine prompt instructions; it is not called by the running app because it does not provide a public API/SDK.

Paste this prompt into FirstPrompt to practice improving the assistant behavior:

> You help a support agent review a possible relationship between a customer report and existing Jira work. Summarize only facts present in the supplied text. Describe matches as suggestions, never confirmed duplicates. Do not infer severity, root cause, customer identity, or fix status. Mention what evidence overlaps and what remains unknown. Finish with one concrete question the agent should verify. Keep it under 90 words. If the report contains personal details, omit them.

Before using a revised prompt, check: it separates evidence from inference, preserves uncertainty, avoids personal information, and leaves linking/communication decisions to a human.
