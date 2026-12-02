<!--
Student Names: Diana Zhaksylyk, Aisha Baurzhankyzy
Student IDs: 240116004, 240116054
Course: PED 379 — Web Programming
Section: 03p
Assignment: Midterm 2 Project
-->

# Instructions for AI assistance in EduSpace

This is the PED 379 Midterm 2 teacher portal based on the supplied EduSpace presentation. Follow the user's instructions and preserve the documented course requirements.

- Use semantic HTML5, external `styles.css`, and vanilla ES6+ `app.js`. Do not add React, jQuery, Bootstrap, Tailwind, or other external frameworks without an explicit requirement approved for the assignment.
- Preserve the five primary sections and the class subpages represented in the eleven-slide design reference. Keep the layout responsive using Flexbox/Grid and media queries.
- Put matching explicit labels on form controls. Use event listeners, custom inline validation, `preventDefault()` on handled submissions, and accessible feedback. Do not use inline JavaScript event attributes.
- Keep all styling in `styles.css`; use meaningful alt text for content images. Support keyboard navigation and visible focus.
- Keep `fetch()`, `async/await`, JSON parsing, HTTP status checks, loading/success/empty/error states, and `try/catch` in the resource loader.
- Preserve Open Library search independently of AI generation and class materials. `OPEN_LIBRARY_API` is public and needs no key. Local JSON samples must be identified as samples rather than live external responses.
- AI Teaching Assistant uses browser `fetch()` to same-origin `/api/ai/generate`, the website server proxy, and the separate `ai-server/server.mjs` process. Keep validation and loading/success/empty/error states. Render generated content as plain text; do not execute returned HTML.
- Select the AI provider only on the server through `AI_PROVIDER=openai|gemini`; do not accept a provider or secret from browser requests. Missing `AI_PROVIDER` preserves Gemini for existing `.env` files. The new `.env.example` selects OpenAI explicitly. Never overwrite a real `.env` or erase its existing Gemini key while adding the alternative.
- Keep `OPENAI_API_KEY` and `GEMINI_API_KEY` only in server-side `ai-server/.env` or the server environment. The keys are not interchangeable. Never include them in `app.js`, static output, logs, responses, Git, or ZIP. Track only `.env.example` without real keys. Use project keys supplied/configured by the teacher or authorized server owner; do not ask the user to paste secrets into chat.
- The OpenAI implementation uses server-side Responses API calls with `store: false`; Gemini remains available independently. Do not automatically fall back to another provider after a permission error. Health metadata and the UI badge should identify the selected provider without exposing secrets.
- AI requests and outputs must not enter localStorage or automatically include student records. Do not describe mocked provider tests as live generation with a real key, promise free API usage, or treat repeated retries as a fix for insufficient project quota.
- Never commit secret keys or credentials. Do not describe browser-local messages or localStorage as real server-side communication, authentication, or multi-user persistence.
- Preserve the student metadata comment at the beginning of source files, using the correct comment syntax. Authors: Diana Zhaksylyk (240116004) and Aisha Baurzhankyzy (240116054); Section 03p; Course PED 379 — Web Programming; Assignment Midterm 2 Project.
- Do not invent student contributions, personal identifiers, GitHub URLs, Canva links, commits, API approval, testing results, or deployment success. Keep README AI disclosure accurate and detailed when changing implementation.
- Use Node.js 22 or newer and run commands from `eduspace`. In Windows PowerShell use `npm.cmd start` for the website at port 4173, `npm.cmd run start:ai` in a second terminal for AI at port 3001, `npm.cmd test` for server tests, and `npm.cmd run build` for public static `dist/`. This avoids the blocked `npm.ps1` wrapper without changing execution policy. No third-party dependencies are required. Static output alone cannot run the AI endpoint.
- Verify changed functionality using checks appropriate to the change. Check forms with invalid and valid inputs, request states, responsive behavior, navigation, and material links when those areas change.
- Physical-phone previews use `npm.cmd run start:lan`; it opts the web server into listening on `0.0.0.0` and prints the computer's IPv4 URLs. Normal `npm.cmd start` remains loopback-only. Keep the AI server on loopback and browser AI routes relative so LAN requests use the same-origin proxy.
- Keep code organized and understandable for the students' oral defense. Add concise comments where they explain a decision; avoid unnecessary abstractions.
- Update source files first and regenerate `dist/` through the build command. Keep delivery archives aligned with the final source version.
