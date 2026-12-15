---
title: Un tirage au sort que chacun peut vérifier
date: 2026-12-15
summary: Sur OnlyCase, ouvrir une caisse donne une photo au hasard. Comment prouver au joueur que le serveur n'a pas triché, sans lui faire confiance ?
tags: OnlyCase, sécurité, cryptographie
draft: true
---

Sur [OnlyCase](../projets.html#onlycase), on ouvre une caisse et on reçoit une photo au hasard, d'une rareté parmi cinq. Le joueur paie pour ce hasard. Il a donc une question légitime : *qui me dit que le site ne me donne pas exprès une photo commune ?*

« Faites-nous confiance » n'est pas une réponse. J'ai voulu que chaque joueur puisse **recalculer lui-même** chacun de ses tirages.

## L'idée : s'engager avant, révéler après

Le principe tient en trois temps.

1. **Le serveur s'engage.** Il choisit un secret, la *graine serveur*, et publie seulement son empreinte SHA-256. L'empreinte ne révèle rien du secret, mais le serveur ne peut plus en changer sans que ça se voie.
2. **Le joueur ajoute sa part.** Après avoir vu cette empreinte, le navigateur choisit une *graine client* (le joueur peut aussi la taper lui-même).
3. **Le serveur révèle.** Quand le joueur change de graine, l'ancienne graine serveur est dévoilée. Il suffit de vérifier qu'elle correspond à l'empreinte publiée, puis de refaire les calculs.

Chaque ouverture combine les deux graines et un compteur :

```ts
const h = createHmac("sha256", serverSeed).update(`${clientSeed}:${nonce}`).digest();
const u1 = h.readUInt32BE(0) / 2 ** 32; // choisit la rareté
const u2 = h.readUInt32BE(4) / 2 ** 32; // choisit la photo
```

Le serveur ne peut pas choisir sa graine en fonction de celle du joueur : il s'est engagé avant de la connaître. Le joueur ne peut pas viser un bon tirage : il ne connaît pas la graine serveur. Personne ne contrôle seul le résultat.

## Les détails qui comptent

Le principe est connu. Ce qui le rend solide, ce sont les cas limites.

- **La graine client vient après l'empreinte, toujours.** À chaque changement de graine, la nouvelle graine serveur n'a pas de graine client. Tant que le joueur n'en a pas fixé une, l'achat est refusé. Sinon, le serveur pourrait proposer une graine client « par défaut » choisie à l'avance.
- **Pas de changement de graine pendant un achat.** Un paiement en cours pourrait sinon tomber sur une graine sans graine client.
- **La base de données ne suffit pas pour prédire.** Les graines serveur n'y sont pas stockées : seuls un sel et l'empreinte le sont. La graine est recalculée à la volée à partir d'une clé maître qui n'est jamais dans la base. Une fuite de la base ne permet donc pas de prévoir les prochains tirages.
- **Une caisse ne change plus de règles.** La vérification d'un ancien tirage dépend des probabilités de la caisse. Modifier celles d'une caisse déjà ouverte rendrait les anciens tirages invérifiables. Nouvelles règles, nouvelle caisse.

## Vérifier aussi la « pity »

Les probabilités ne sont pas fixes. Après 75 ouvertures sans légendaire, sa chance augmente de 6 points à chaque ouverture, et la 90ᵉ en donne forcément une. Une rareté Rare ou mieux est aussi garantie toutes les 10 ouvertures. Avec ces protections, le taux réel de légendaire passe de 1 % affiché à 1,8 % environ.

La vérification refait donc tout l'historique : la rareté (graine et compteurs de pity) **et** la photo, choisie parmi celles que le joueur ne possède pas encore, à l'état de sa collection au moment du tirage.

## Deux moteurs, un seul résultat

Le site tourne sur Node.js, et une partie du backend passe en Rust. Les deux moteurs de tirage doivent donner exactement le même résultat, au bit près : un écart d'arrondi ferait passer un tirage honnête pour truqué.

Des tests « golden » rejouent les mêmes tirages dans les deux langages et comparent les sorties. D'autres balaient le nombre aléatoire juste avant et juste après chaque seuil, et simulent 400 000 ouvertures pour retrouver les taux affichés sur la page de la caisse.

## Ce que j'en retiens

La cryptographie est la partie facile : un HMAC et une empreinte. Le travail est ailleurs : l'ordre des opérations, les états intermédiaires (un achat en cours, une graine pas encore choisie) et la discipline de ne jamais modifier ce qui a déjà servi. Un système vérifiable, c'est surtout un système qui ne s'autorise pas d'exceptions.
