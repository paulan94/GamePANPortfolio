---
layout: case
title: How the intro and Window were made
lede: The homepage intro and the sea scene are both code. AI coding agents wrote it and I directed. Here's what I decided, what the agents did, and how I checked it.
permalink: /experiments/how-it-was-made/
description: How Paul An made this site's homepage intro and the Window sea scene with AI coding agents, and how the results were checked.
back_url: /experiments/
section: experiments
back_label: Experiments
---

{% include elements/glance.html rows="My part=Concept, direction, every yes and no|Agents=Claude, writing the code|Made with=WebGL2, canvas, Web Audio; no libraries|Dates=December 2026" %}

## What I decided

**I scrapped the first intro.** It was a seven-second film of a fighter punching through a wall with my name behind it. It went through twelve versions: a 3D fighter, simulated cloth, a wall that broke at the fist. Honestly it was a 6 out of 10, and it wasn't a sample of my work, so I dropped it.

**I wanted game design, not a film.** The intro that's live drops my name three times. Each take lands differently, the way a hit changes when you tune it. The page underneath is the real page from the first frame, and there's a small sailor along for the ride.

**The big scene moved off the homepage.** Window started as an intro idea. Then it grew a sea serpent, a kraken, a UFO and a tsunami, and I liked it more every time. It's cool, but it isn't what a recruiter needs in the first ten seconds. So it lives here in Experiments, and the homepage got something short.

**Most of my notes were about feel.** Timing and weight, mostly. The creature's eye was a good moment but stayed too long. The first soundtrack was too much for a page people open at work. The polished versions with nothing to find were also a 6 out of 10. It got good once things had consequences: the UFO takes the boat, the kraken throws it, the sailor yells.

## What the agents did

Claude wrote the code: the shaders, the motion, the sound and the tests. I work with it the way I'd work with an engineer and an animator. I say what I'm after, look at a rough version early, and say what's wrong with it. For Window I also had three separate reviewers go through a finished build before I signed off.

## How it was checked

- **Flashes.** A meter counts flashes against the accessibility limit of three in a second. Two earlier versions failed it and never went live.
- **Phones.** Scripted tests at phone sizes, including the width of my own phone, check that nothing overlaps and every control can be tapped.
- **Skip, Replay and sound.** Each has a test. Skip is always there, and the page works with sound off.
- **Without the extras.** With reduced motion, without WebGL or without JavaScript, you get the finished page right away.

Not checked yet: Safari, Firefox and older laptops. If something breaks there, tell me.

## What isn't AI

Nothing you see here is a generated image or video. The boat, the sea and the creatures are drawn by code while the page runs. The sound is synthesized in the browser, apart from one public-domain recording of a yell.

[Open Window]({{ '/experiments/window/' | relative_url }}) · [Replay the intro]({{ '/?play' | relative_url }})
