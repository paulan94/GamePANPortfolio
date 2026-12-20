---
title: DCKO
tags: [Dropfake]
style: fill
color: info
description: Senior Game Designer, Combat, on DCKO at Drop Fake
date: 2026-01-15
permalink: /blog/dropfake-portfolio
---

##### Last updated December 9, 2026

{% include elements/figure.html image="/assets/img/dcko-splash.webp" caption="DCKO, a DC Comics tag-team mobile fighter" %}

{% include elements/glance.html rows="Role=Senior Game Designer, Combat|Studio=Drop Fake|Engine=Unity|Dates=2024 to present|Status=Soft launch; worldwide February 25, 2027" %}

<p class="jump"><a href="#the-game">The game</a><a href="#character-kits">Character kits</a><a href="#systems-design">Systems design</a><a href="#technical-range">Technical range</a><a href="#ftue-and-onboarding">FTUE</a><a href="#how-i-work">How I work</a><a href="#a-note-on-ai">AI</a></p>

I'm the senior combat designer on DCKO, a WB/DC licensed 2v2 tag-team fighter with real-time PvP. It's live in soft launch across five countries and launches worldwide on February 25, 2027. I've led the design for most of the roster and defined the combat rules and timings the rest of the game is built on. I carry features from a blank page through prototype, tuning, launch, and live hotfixes.

I came to design from software engineering: Meta, Boeing, and startups, then gameplay engineering. When a feature needs a tool, a script, or a fix in backend data, I build it myself rather than wait in a queue. The engineering makes me fast. The design calls are the job.

---

## The game

DCKO is a tag fighter built for phones. One character is on the field at a time, the partner contributes from off-field, and a shared gauge pays out a combination attack between the two. Fights last 30 to 60 seconds, and players fight each other live.

The tag is the core design constraint. Every kit has to read clearly on its own and create real interplay with whoever it hands off to: on-field versus off-field roles, and what one character sets up for the next. That interplay is where the most interesting design lives, and where most of my work has been.

{% include elements/clips.html files="tag-ins,assists" names="Tag-ins,Assists" caption="Official clips. The footage is the whole team's work; my part is the rules behind it." %}

---

## Character kits

Kits are the bulk of my work. I take each one from a blank page to live.

One that is public: The Flash. I led his design, with help from my peers.

{% include elements/youtube.html id="kiZbekoQ3Pk" title="The Flash: Legend Spotlight trailer" caption="The Flash, official Legend Spotlight trailer" %}

### A full rebuild in six weeks

The clearest example is a kit I restarted from the ground up and had shipping about six weeks later. The character has two modes and one identity: in one she takes her team's pain, and in the other she makes the opponent share hers. The kit needed a new stacking curse status, a white health sustain system, and the game's first character-unique Super Move. That Super became the template for the unique Supers the team is building next. After launch her assist was jumping in at the wrong moments, so I reworked the trigger and shipped it as a hotfix.

### A kit built on risk

Another kit runs on a deal system. The character strikes one of three rotating pacts, gets the buff up front, and keeps it for the fight only by meeting a skill condition inside a time window. Fail, and he takes on debt that compounds. Each deal's debt is eased by the next deal in the rotation, so a bad spiral always has a designed way out. Clear all three and a fourth pact opens up: the biggest payoff in the kit, with a failure state that resets everything.

### New characters and reworks

I owned the team's first brand-new character from kickoff: creative reference, a breakdown of gameplay and presentation do's and don'ts, then the full kit. I also rework older kits to sharpen their niche, so they stay worth bringing as the roster grows.

### Rules I design by

- Stacks should pay off on spend and transition moments, not passive hoarding.
- A setup character reads only their own conditions, but their payoff amplifies the whole team. That keeps the engine strong without tangling it into everyone else's kit.
- Niches are healthy. A kit that crushes damage-over-time teams and is fine elsewhere makes a better roster than another generalist, as long as nobody is dead on arrival outside their niche.
- Assists are automatic, so the trigger condition is the whole design.
- Counterplay ships with the power. A strong defensive tool like a parry stun needs an answer players can see and execute, or the matchup turns into a coin flip.

---

## Systems design

Underneath the kits are the systems that keep a growing roster coherent, readable, and cheap to extend. I've built or reworked most of them.

### Class framework

I helped establish a four-class model that gives every character a clear mechanical identity and a clear job on a team: raw damage, sustain, evasion and tempo, or setup and debuff. Classes aren't cosmetic tags. They set expectations for what a kit is for and give the team a shared vocabulary for pitching, reviewing, and tuning.

I maintain the class profiles underneath it: role, energy behavior, the soft-counter wheel, and which classes get Unstoppable, unblockables, and throw escapes. That keeps classes from bleeding into each other as the roster grows.

### Combat rules and frame data

I built the reusable combat patterns new characters inherit: combo and cancel windows, defensive counters, and simple resource rules. A new kit starts on proven scaffolding, with no need to reinvent timing and state tracking, which cuts implementation time and the surface area for bugs.

I own much of the frame-level tuning too. I audited special moves across every character, grunt, and drone variant, then standardized hit frames and slide distances so specials reliably connect after enders. The findings went out as a breakdown per discipline (animation, VFX, and gameplay) rather than one long bug list.

Then I reworked light and medium timings (hitstun, blockstun, slides, knockback), validated them on a pilot batch, and propagated them across the full roster myself. Neutral comes from frame data, not feel: a blocked light ender is tuned to be punishable by a light, but not a medium.

{% include elements/framedata.html %}

{% include elements/clips.html files="combos,throws" names="Combos,Throws and techs" %}

### Status effects

I design statuses at the system level as well as per kit. That includes a new roster-wide speed status built from a clean slate (offensive agility, the counterpart to the existing defensive evasion status) and kit statuses like a stacking curse and a damage-sharing buff.

I also maintain the catalog and the rules everything follows: per-stack ramping, pausing during Super Moves, and HUD budgets so the screen stays readable mid-fight.

### Progression

I design, document, and implement the systems that sit on top of kits: how a character deepens as players invest in them. Dupe progression is a base curve that has to stay meaningful across roughly 100 levels, with no cliffs and no runaway compounding.

On top of the curve sit five milestone bonuses. The last one can be transformative, but it never deletes counterplay. I've written full bonus sets for a large share of the roster, with separate tracks per rarity variant and the tunable thresholds engineering and content build against.

### Energy economy

I ran a system-wide energy gain pass across every attack type, on both the attacker and defender side. Naive rounding left cells unchanged, so I moved to floor rounding. Auditing the totals then showed the pass overshooting and hitting attackers harder than defenders.

That shifts momentum and comeback pacing, not just how fast meter fills. I flagged it and made the remaining calls row by row rather than ship a rounding artifact.

{% include elements/clips.html files="specials,tag-team-supers" names="Super Moves,Tag-team Supers" %}

### Tag-team systems

Because the game is built on tagging, a lot of my design happens between two characters: how the off-field partner contributes, what triggers a hand-off, and how to keep it readable when it could easily become a soup of hidden triggers. I've driven the definition and rework of these shared systems with engineering and design direction, including hard cuts when a mechanic was too opaque or too costly to support. (It always hurts.)

Some pairs are built as deliberate loops: one character's burn feeds the other's magic damage, which keeps the burn going. Those get tuned as one system, not character by character. I also pressure-test other designers' system proposals before they reach production.

---

## Technical range

My engineering background is there to multiply the design work. In practice:

- **Tools.** I build in-engine Unity tools that cut iteration time for designers, animators, and artists.
- **Automated QA.** I built LLM-driven QA: always-on agents that run on intervals and check gameplay against defined standards, so regressions surface without anyone going looking.
- **Debugging.** I debug gameplay scripts and backend server data directly instead of blocking on engineering.
- **Prototyping.** I prototype in Unity/C# to validate feel, readability, and timing before animation or VFX effort is committed.
- **Buildable specs.** I spec effects against the engine's hit-event pipeline (what data exists at which phase of a hit), so what I hand engineering is buildable as written.
- **Ability text pipeline.** Kits go straight from design to paste-ready display strings against the live data schema, checked against a verified keyword registry so nothing ships linking to a keyword that doesn't exist.
- **Data jobs.** I script roster-wide Python jobs, like mapping every special move to its animation timeline and asset path.

**Tools and tech:** Unity, C#, UE5, Gameplay Ability System, Blueprint, visual scripting, Python, LLM APIs and agent tooling, Jira.

---

## FTUE and onboarding

I built the first-time user experience to teach through play instead of front-loading rules, so new players hit less friction and reach their first real fight faster. I author the tutorial flows directly in visual scripting graphs.

That includes coaching on dropped combos, and a guided-hands fallback that freezes time and only accepts the right input after repeated misses. Most of the design is in the sequencing: the combo-ender medium is taught later, in context, rather than bundled with the dash-in medium.

---

## How I work

I carry features end to end and coordinate the cross-discipline work myself (animation timing, VFX clarity, code hooks) instead of throwing a doc over a wall.

1. **Concept:** define player goals and mechanical intent.
2. **Prototype:** a minimal in-engine build to test feel and readability.
3. **Playtest and instrument:** targeted feedback, playtest notes, telemetry where it exists.
4. **Tune:** iterate parameters, animation windows, and feedback until it's clear and balanced.
5. **Handoff:** concise docs, tunable data, and implementation notes for engineering and content.
6. **Live:** watch it in players' hands, hotfix what breaks, and carry the lessons into the next kit.

Beyond my own features:

- **Team building.** I scoped a dedicated gameplay support role so art gets a direct line for gameplay bugs and visual script fixes, and design time stays on design. I also interview candidates for senior combat design and VFX roles.
- **Launch.** I've contributed to launch planning: trailer benchmarking, pre-registration strategy, creator targeting, and community sentiment across fighting game and mobile audiences.
- **Genre knowledge.** I keep a working read on the competitive field (Marvel Contest of Champions, Injustice mobile, 2XKO, Invincible VS) and a taxonomy of comeback mechanics I draw on when tuning momentum.

---

## A note on AI

I use AI tooling every day for code generation, notes, documentation, and exploring ideas. It speeds up the parts of the job that aren't judgment, and the judgment stays mine.

The biggest thing I've built with it at work is a suite of interconnected AI skills that encode the game's rules: combat system and frame data, class profiles, the full status catalog, the kit design framework, progression rules, ability string formatting, and tutorial authoring patterns. Knowledge that used to live in my head is now something the whole team can query ("is this on-class?", "does this status exist?", "can the engine do this?") without pulling me into a thread. Nobody assigned it. I built it because that information didn't exist anywhere else.

Outside work I build with LLMs constantly, mostly to learn where agents hold up and where they break:

- A personal assistant on a Python server and the Claude API, wired into my calendar, email, and spreadsheets.
- An autonomous pipeline that turns trending search topics into short informational videos, each one built to improve on the last.
- A god sim where villages forage, keep warm, and advance technologically on their own, built as an exercise in agent-driven development.

---

## Under NDA

Unreleased characters and mechanics are covered under NDA for now. I'm happy to walk through detailed design work, tradeoffs, and specific contributions in a private conversation.

## Links

[Official Game Page](https://playdcko.com/)

[Official Studio Site](https://www.dropfake.com/)
