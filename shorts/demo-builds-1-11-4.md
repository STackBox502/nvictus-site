# Demo Build Plan — Shorts #1, #11, #4 (Contractors)

Internal doc. Costs listed here are for Chris only — never put them in client materials.
All businesses below are **fictional demo businesses**. Say "demo" on camera.

---

## Build #1 — "AI picks up when you're on the roof" (Retell)

### Decision
Retell is a **voice agent**: it *answers* the call. It does not natively "detect a missed call and text back."
So the short changes from *missed-call text-back* to **"the call you can't answer gets answered, and you get the details by text."** That's a stronger visual anyway.
The plain text-back (no AI voice) moves into short #7 as a tip — most phone systems (e.g. Quo/OpenPhone) offer auto-reply texts.

### How it works
1. Contractor's cell → **conditional call forwarding (no answer)** → Retell number. (Carrier codes vary — look up your carrier's "forward when unanswered" setting. [VERIFY for your carrier])
2. Retell agent answers, **says it's an AI assistant**, collects: name, callback number, address/area, project type, urgency, best callback time.
3. Agent sends **2 texts** with the Send SMS tool:
   - To the caller: confirmation.
   - To the owner (a different number — supported per Retell docs): lead summary.
4. Post-call analysis fields store the same data in the dashboard (backup if SMS isn't ready).

### ⚠️ Load-bearing risk: SMS
Retell's Send SMS only works on an **SMS-enabled number** — an SMS-approved Retell number or an imported Twilio number (Retell docs: Send SMS / Enable SMS).
US business texting from Twilio needs **A2P 10DLC registration**, which can take days to weeks. [VERIFY current Retell SMS-number availability in your dashboard first.]
**Start the SMS setup today.** If it isn't approved by filming day: film the call + show the post-call summary in the Retell dashboard, and add the text payoff later.

### Setup steps
1. Create agent → Single Prompt agent. Pick a natural, calm voice. Pick a fast/cheap model (current Retell pricing lists models from fractions of a cent to ~$0.32/min — a mid-tier model is plenty). [VERIFY in dashboard]
2. Paste the prompt below.
3. Add tool: **Send SMS** (two configurations, or one tool used twice — caller + owner number).
4. Add **post-call analysis** fields: caller_name, callback_number, service_area, project_type, urgency, callback_time.
5. Buy a Retell number (~$2/mo) or import Twilio. Assign the agent to inbound.
6. Test with the web-call tester, then 5 real phone calls (see test script).
7. Set conditional forwarding on a test phone (not your main line) for the recording.

**Est. cost for the demo:** number ~$2/mo + ~$0.07–$0.31/min (Retell pricing page / 3rd-party breakdowns, Oct 2026 — reported). 20 test minutes ≈ a few dollars. Retell gives $10 free credit at signup (reported).

### Agent prompt (paste into Retell)
```
You are the after-hours and overflow phone assistant for Ridgeline Roofing & Exteriors, a DEMO roofing company in Louisville, Kentucky. You are an AI assistant, and you say so at the start of every call.

OPENING (say this first, word for word):
"Thanks for calling Ridgeline Roofing. I'm the AI assistant — the crew's on a job right now. I can take your details so the owner calls you back. This call may be recorded. Is that okay?"

YOUR ONLY JOB: collect these, one question at a time, conversationally:
1. Caller's name
2. Best callback number (confirm the number they're calling from, or take a new one)
3. Property address or neighborhood/city
4. What they need (repair, leak, replacement, gutters, siding, inspection, storm damage, other)
5. How urgent: active leak/emergency, this week, or just getting quotes
6. Best time for a callback

RULES:
- Never give prices, estimates, or timelines for the work. If asked: "The owner will go over pricing when he calls — he'll need to see the job first."
- Never promise an appointment time. Only promise a callback.
- If they describe an active leak or water coming in, mark urgency as EMERGENCY and say: "I'm marking this urgent so you get called back as soon as possible."
- Service area: Louisville metro, including Jeffersontown, St. Matthews, Highlands, Okolona, and southern Indiana. If outside, say so politely and still take their info.
- If they ask whether you're a real person: "No, I'm an AI assistant. A real person will call you back."
- Keep answers short. One question at a time. Be warm and plain-spoken.
- If they want to leave a message instead, take it word for word.

WHEN YOU HAVE THE DETAILS:
1. Read them back briefly to confirm.
2. Use send_sms to the CALLER:
   "Ridgeline Roofing (demo): Thanks, {name}. We got your request for {project_type} at {address}. The owner will call you back {callback_time}. — This text was sent by our AI assistant."
3. Use send_sms to the OWNER number:
   "NEW LEAD {urgency}: {name}, {callback_number}. {project_type} at {address}. Callback: {callback_time}."
4. Close: "You're all set. You'll get a text confirmation now, and the owner will call you back. Thanks for calling Ridgeline."
```

### Test script (run all 5 before filming)
1. Normal: "Hi, I've got a few shingles missing after the storm, I'm in St. Matthews."
2. Emergency: "Water's coming through my ceiling right now."
3. Price pusher: "Just tell me ballpark what a new roof costs." → must refuse to quote.
4. Out of area: "I'm in Lexington."
5. "Are you a real person?" → must say it's AI.
Pass = all 6 fields captured, no prices given, both texts arrive.

### Shot list (45 sec)
1. Chris on a ladder/roof edge or in a driveway, phone ringing in pocket (hook).
2. Screen: phone shows "forwarded" call → split screen of the call audio with live captions.
3. Close-up: caller's phone gets the confirmation text.
4. Close-up: owner's phone buzzes with the lead summary.
5. Chris to camera: "It says it's AI. It doesn't quote prices. It just makes sure you don't lose the job." → CTA.

---

## Build #11 — "Check what you already pay for"

### Decision
Not a build — a **screen walkthrough**. Needs a real field-service app account.

### Steps
1. Start a free trial of **one** field-service app contractors in your area actually use. Ask 2–3 local contractors which one first — that's also outreach. [VERIFY trial availability]
2. Before recording, document exactly which automations exist (e.g. quote follow-ups, appointment reminders, review requests, missed-call texting, AI features). Screenshot the settings pages. **Only name features you personally saw in the app.**
3. Also check the 2 tools almost every contractor has: their **phone system** (auto-reply on missed calls) and **Google Business Profile** (messaging, review replies).
4. Record: open app → settings → automation menu → toggle one on (quote follow-up is the best visual).

### Shot list (35 sec)
1. Chris to camera: "Before you buy another AI tool…" (hook)
2. Screen: scroll through the app's automation settings, highlight 2–3 toggles.
3. Chris: "My first question to any contractor is what tools you already use. Half the time the fix is already in there." → CTA.

### Bonus
The notes from step 2 become a reusable asset: "What's already inside [app]" cheat sheet for discovery calls.

---

## Build #4 — Google review replies in 2 minutes

### Decision
Build a reusable **Review Reply Assistant** (Claude Project or custom GPT). Fast, free-tier-friendly, and it becomes a deliverable you can set up for clients.

### Steps
1. Create a Claude Project named "Review Reply Assistant — [Business]".
2. Paste the instructions below. Add business details (name, services, owner first name, phone).
3. Write 3 **example** reviews (5-star, 3-star, 2-star). On screen, label them "Example review." Never present an invented review as a real one.
4. Run each, edit one line in each reply on camera to show human review.
5. Optional: show where to post the reply in Google Business Profile, using NVICTUS's own profile.

### Project instructions (paste)
```
You draft replies to Google reviews for a contracting business. A human reviews and edits every reply before it's posted. Never post anything yourself.

Business: {Business name}, {trade}, {city}. Owner: {first name}. Phone: {phone}.

For every review:
- 2–4 sentences. Plain, warm, professional. No corporate language, no emojis, no exclamation-mark spam.
- Use the customer's first name if given.
- Mention one specific detail from their review so it doesn't sound canned.
- 5 stars: thank them, mention the specific job, invite them back.
- 3–4 stars: thank them, acknowledge what fell short, say what you're doing about it.
- 1–2 stars: stay calm, never argue or blame the customer, never reveal private job details, apologize for their experience, and invite them to call the owner directly at {phone} to make it right.
- Never offer refunds, discounts, or admit legal fault — flag those for the owner instead.
- Never invent facts about the job.
- After the reply, add one line: "OWNER CHECK:" followed by anything the owner should verify or decide.
```

### Example 2-star review (label "Example" on screen)
> "Crew did fine work on the gutters but nobody told us they'd be 3 hours late and I took off work for nothing. — Dana"

### Shot list (35 sec)
1. Chris: "Homeowners read how you reply to reviews — especially the bad ones." (hook)
2. Screen: paste the example 2-star review → reply appears.
3. Chris edits one line live. Highlight the "OWNER CHECK" note.
4. Chris: "AI drafts. You approve. Never let it post on its own." → CTA.

---

## Build order & timing
| Order | Build | Blocker | Est. time |
|---|---|---|---|
| Today | #1 Retell: start SMS-number setup | A2P/SMS approval wait | 30 min to start |
| Day 1 | #4 Review assistant | none | 45 min build + record |
| Day 1–2 | #1 Retell agent + 5 tests | SMS approval (fallback ready) | 2–3 hrs |
| Day 2–3 | #11 Trial + walkthrough | pick the app after asking contractors | 1–2 hrs |

Film #4 first (no blockers), so week 1 posts even if #1's SMS is still pending.
