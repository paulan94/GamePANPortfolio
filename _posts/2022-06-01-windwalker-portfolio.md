---
layout: case
title: Windwalker
lede: "A turn-based monster-collector RPG for PC, with more than 300,000 procedurally generated items and creatures. I founded the studio, and designed and programmed the game."
description: "Windwalker, a turn-based RPG released on Steam in 2023, designed and programmed by Paul An."
image: /assets/img/windwalker/combat.webp
share: /assets/img/share/windwalker.jpg
section: work
css: [bench]
js: [bench]
---

{% include elements/figure.html image="/assets/img/windwalker/combat.webp" alt="Windwalker combat: a knight and a mage face four creatures in a desert, with skill buttons along the bottom" caption="Turn-based combat, with the debug buttons I used for balancing" %}

{% include elements/glance.html rows="Role=Founder, designer and programmer|Studio=Rev Dev Studios|Engine=Unity / C#|Dates=2021 to 2023|Status=Released on Steam, October 2023" %}

I led design on a small team and built most of what I designed: combat, progression, economy and enemy AI. Combat had three rules. Reward game knowledge, such as exploiting enemy weaknesses. Stay friendly to casual players. Keep the wait between turns short.

## One number to balance everything

Each stat was worth a set amount of "power level". One point of strength, for example, gave damage, health, defense and regeneration that together came to about 1.25. Adding those up told the player how strong an item was.

The same number then set how strong a monster should be at each level, and how much each class's passive abilities were worth. One scale covered items, monsters and classes.

{% include elements/figure.html image="/assets/img/windwalker/shop.webp" alt="The Windwalker shop, showing an uncommon crown with its power level, rarity and stats" caption="Generated items in the shop, each with its power level" %}

## Many creatures from a small budget

We could not afford many unique models or animations, so I reused the item generator to make monsters. A creature's type set its base stats, and an archetype such as offensive, defensive or spellcaster pushed them in one direction until it reached the right power level. Fights varied, but players could still learn what each creature did.

## Enemies that follow rules players can learn

Enemies chose their action from the state of the fight plus some randomness that I set per monster. They could cleanse a debuff, heal a hurt ally, or use an area attack when two or more targets were up. A threat stat decided who they went for, so a tough pet could draw attacks away from a fragile player.

{% include elements/figure.html image="/assets/img/windwalker/enemy-ai.webp" alt="Flowchart of the enemy AI: a chain of checks for each spell type, falling back to a basic attack" caption="How an enemy picks its move" %}

## Testing without playing every fight

I had been logging fights by hand. To go faster, I let the AI play the player's side too, and wrote each result to a spreadsheet. The first small runs showed level 25 mages losing far more often than warriors and rangers, which told me where to look next.

Here's a small version of that test. It opens on a first run, and the mage is behind again. Change a rule, run it again, and compare.

{% include elements/bench.html %}

{% include elements/youtube.html id="PY4WNLQtw6g" title="Windwalker automated combat testing" label="Play video" caption="The real test running in Unity, from my devlog in March 2023" %}

[More on automated combat testing]({{ '/blog/automated-testing' | relative_url }}) · [Windwalker on Steam](https://store.steampowered.com/app/2377890/Windwalker/)
