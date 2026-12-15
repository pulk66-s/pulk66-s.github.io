---
title: A random draw anyone can verify
date: 2026-12-15
summary: On OnlyCase, opening a case gives a random photo. How do you prove to the player that the server did not cheat, without asking them to trust it?
tags: OnlyCase, security, cryptography
draft: true
---

On [OnlyCase](../projets.html#onlycase), you open a case and get a random photo, in one of five rarities. Players pay for that randomness, so they have a fair question: *how do I know the site isn't handing me a common photo on purpose?*

"Trust us" is not an answer. I wanted every player to be able to **recompute each of their draws themselves**.

## The idea: commit first, reveal later

It works in three steps.

1. **The server commits.** It picks a secret, the *server seed*, and publishes only its SHA-256 hash. The hash reveals nothing about the secret, but the server can no longer change it without being caught.
2. **The player adds their share.** After seeing the hash, the browser picks a *client seed* (players can also type their own).
3. **The server reveals.** When the player rotates seeds, the old server seed is disclosed. Check that it matches the published hash, then redo the maths.

Each opening combines both seeds and a counter:

```ts
const h = createHmac("sha256", serverSeed).update(`${clientSeed}:${nonce}`).digest();
const u1 = h.readUInt32BE(0) / 2 ** 32; // picks the rarity
const u2 = h.readUInt32BE(4) / 2 ** 32; // picks the photo
```

The server cannot pick its seed based on the player's: it committed before knowing it. The player cannot aim for a good draw: they don't know the server seed. Nobody controls the outcome alone.

## The details that matter

The scheme is well known. Edge cases are what make it hold.

- **The client seed always comes after the hash.** After every rotation, the new server seed has no client seed, and purchases are refused until the player sets one. Otherwise the server could offer a "default" client seed chosen in advance.
- **No rotation during a purchase.** A payment in progress could otherwise land on a seed with no client seed.
- **Reading the database is not enough to predict.** Server seeds are not stored there, only a salt and the hash. The seed is recomputed on the fly from a master key that never touches the database, so a database leak does not reveal upcoming draws.
- **A case never changes its rules.** Verifying an old draw depends on the case's odds. Editing the odds of a case that has already been opened would make past draws unverifiable. New rules, new case.

## Verifying the pity too

The odds are not fixed. After 75 openings without a legendary, its chance rises by 6 points per opening, and the 90th guarantees one. Rare or better is also guaranteed every 10 openings. With these protections, the real legendary rate goes from the advertised 1% to about 1.8%.

So verification replays the whole history: the rarity (seed and pity counters) **and** the photo, picked among the ones the player does not own yet, as their collection stood at the time of the draw.

## Two engines, one result

The site runs on Node.js, and part of the backend is moving to Rust. Both draw engines must give exactly the same result, bit for bit: a rounding difference would make an honest draw look rigged.

"Golden" tests replay the same draws in both languages and compare the outputs. Others sweep the random number just below and just above each threshold, and simulate 400,000 openings to find the rates shown on the case page.

## What I take away

The cryptography is the easy part: one HMAC and one hash. The work is elsewhere: the order of operations, the in-between states (a purchase in progress, a seed not chosen yet) and the discipline of never changing what has already been used. A verifiable system is mostly a system that allows itself no exceptions.
