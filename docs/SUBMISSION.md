# Submission notes (for the PromptWars form)

## Changes / updates in this deployed version (under 1024 characters)

SaafHawa v1: a Gemini-powered winter smog assistant for Indian families and communities. Live Open-Meteo/CAMS data for any Indian city (search or GPS) with source and timestamp; Indian CPCB AQI computed with official 24 h/8 h averaging; CPCB health advice per family member; smog-trap indicator from boundary layer and wind; 24 h PM2.5 chart with cleanest/smoggiest hour and a morning/afternoon/evening plan; three pillars (low-emission routine, indoor air hacks, sustainable alternatives) where every action shows an engine-computed impact (% less PM2.5, kg CO₂/day, ₹/month) plus daily totals; WhatsApp-ready community notice; Hindi or English; follow-up chat. Gemini numbers are grounded against computed facts and a labelled fallback keeps the app working without AI. ~100 automated tests (~97% line coverage, axe accessibility audits), strict CSP, rate limits, Zod validation, Cloud Run container.

## GenAI services utilized (under 1024 characters)

Google Gemini via the @google/genai SDK, server-side only on Cloud Run. Models gemini-3.5-flash-lite → gemini-3.8-flash → gemini-3.7-flash → gemini-3.1-flash-lite with automatic failover. 1) Plan narrative: Gemini receives engine-computed facts (live AQI, forecast windows, household profile, actions with impacts) inside <facts> delimiters and returns schema-constrained JSON (responseJsonSchema): a household briefing, morning/afternoon/evening plan, a personalised "why" per action and a community WhatsApp notice, in English or Hindi. A grounding check rejects any number not in the facts. 2) Chat: on-topic follow-up answers with the current reading as context. Built with Claude Code (Anthropic) for planning, coding and tests.

Google Gemini via the @google/genai SDK, server-side only on Cloud Run, with model failover (gemini-3.5-flash-lite → gemini-3.8-flash → gemini-3.7-flash → gemini-3.1-flash-lite). 1) Plan narrative: Gemini receives engine-computed facts (live AQI, forecast windows, household profile, actions with impacts) inside <facts> delimiters and returns schema-constrained JSON: a household briefing, a morning/afternoon/evening plan, a personal "why" per action and a WhatsApp community notice, in English or Hindi. A grounding check rejects any number not in the facts. 2) Chat: on-topic follow-up answers using the current reading as context. A labelled deterministic fallback runs if Gemini is unavailable. Built with Claude Code (Anthropic) for planning, coding and tests.

## LinkedIn post draft

Winter smog is back, and an AQI number alone doesn't tell a family what to do.

For #PromptWars Challenge 6 I built **SaafHawa**, a Gemini-powered Urban Air Quality Assistant for Indian families and communities.

What it does:
• Reads live air for any Indian city and computes the official CPCB AQI
• Finds today's cleanest and smoggiest hours and builds a morning/afternoon/evening plan
• Gives a low-emission routine, indoor air hacks and sustainable swaps for _your_ household
• Shows the impact of each choice: % less PM2.5 breathed, kg CO₂ and ₹ saved
• Writes a WhatsApp notice for your society or school group, in English or Hindi

How I built it:
🛠 Tools: Claude Code for planning, coding and testing; Google Gemini (@google/genai) inside the app; Open-Meteo/CAMS for live data; Cloud Run for hosting.
🏗 Architecture: a pure TypeScript engine computes every number; Gemini only explains them. A grounding check throws out any figure the model invents, and a built-in fallback keeps the app running without AI.
🧠 Prompt flow: I started from the problem statement, mapped each phrase to a feature, then iterated prompts for structured JSON output, delimiters against prompt injection, and per-household personalisation.
✅ ~100 automated tests, axe accessibility audits, strict CSP and rate limits.

What GenAI did vs me: AI wrote most of the code and drafts; I chose the scope, the CPCB method, the impact model and reviewed every output.

🔗 Live: https://saafhawa-13360052787.asia-south1.run.app · Code: https://github.com/codersneha/saafhawa
#PromptWars #GoogleGemini #AirQuality #BuildWithAI #Hack2Skill
