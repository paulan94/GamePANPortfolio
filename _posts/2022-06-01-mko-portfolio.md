---
layout: case
title: "Mortal Kombat: Onslaught"
lede: "Mortal Kombat on mobile: collect a roster, build a team, and fight in real-time PvE and PvP. I designed and built playable characters on the combat team."
description: "Character design on Mortal Kombat: Onslaught at NetherRealm Studios, by Paul An."
image: /assets/img/mko/keyart.jpg
section: work
---

{% include elements/youtube.html id="iFtSZtcX7IU" title="Mortal Kombat: Onslaught launch trailer" caption="Official launch trailer" %}

{% include elements/glance.html rows="Role=Game Designer, combat team|Studio=NetherRealm Studios|Engine=Unreal Engine 5|Dates=2023 to 2024|Status=Debuted #1 free on Google Play; closed October 2024" %}

I designed and built more than ten playable characters in Unreal Engine 5 with the Gameplay Ability System. These are seven of my favorites:

{% include elements/roster.html %}

## Klassic Kabal: a team that was too slow

Klassic Kabal, Kitana, Sub-Zero and Sonya are built around one mechanic: damage over time. For the rerelease I worked on all four kits and handled most of Kabal myself.

**The team.** Kabal applies damage over time and stacks it. Kitana spreads it and heals the team from it. Sub-Zero amplifies it. Sonya detonates it. Kabal is the support: his debuffs and stacks grow with each living Klassic teammate.

**The problem.** In Arena the team could not apply damage over time fast enough to matter. Three auto abilities did all the applying, and Kitana's spread shared their cooldown, so the order they fired in decided the team's damage.

**Options weighed.**

- Wider reach: make the poison half of Kabal's first auto ability hit an area.
- Faster abilities: start the backline with Quicken, so its damage over time is out before Kitana spreads it.
- More survivability: an opening defense boost, and more healing for each poisoned enemy.

The reworked team later made the list of top PvP teams I kept for the designers.

## MK1 Kenshi: one kit, pass by pass

{% include elements/figure.html image="/assets/img/mko/shots/mk1-kenshi-crop.webp" alt="MK1 Kenshi drawing his sword" caption="From the in-game event screen announcing MK1 Kenshi" %}

I implemented Kenshi's kit in Unreal Engine 5: basic attacks, an auto special, two passives, an ultimate, and two kombos with a Kung Lao kameo. Every ability got a choreography pass and a functionality pass, then a second pass of fixes. Most of that work is edge cases:

- Damage from Sento, his spirit sword, counts as Kenshi's own, so the Kung Lao kameo cannot trigger it.
- If Kung Lao is already in the fight, the kameo part of the ability is skipped.
- The counterattack animation runs 30% faster, and it now extends Unhealable.
- When the ultimate targeted Kenshi himself, the kameo could hit him. It now finds the next closest enemy.

## Counterplay you can read on a phone

{% include elements/clip.html src="/assets/video/mko/targeting.webm" poster="/assets/img/mko/shots/skarlet-fight.webp" ratio="2.123" label="Mortal Kombat: Onslaught boss fight" caption="In-game capture. Aiming a special draws its area on the ground before it fires." %}

I set readability and counterplay targets per character, such as telegraphs and punish windows, for touch input and small screens.

I also kept a reference of the top PvP teams, with each character's relic and gear set, so designers could rebuild them in playtests. I maintained internal design docs and contributed to the player-facing patch notes.
