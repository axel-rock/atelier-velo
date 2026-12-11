# Atelier Vélo

Le suivi des réparations d'un atelier indépendant de vélos électriques, à Nantes : une quarantaine de réparations par semaine, un comptoir et un atelier.

En un coup d'œil, l'équipe voit quels vélos sont là, où en est chacun, et lesquels sont en retard. En deux clics, elle prévient le client.

## Démarrer

Il faut seulement [Node.js](https://nodejs.org) version 20 ou plus récente. Rien à installer, pas de compte, pas de clé.

```
node server.mjs
```

Puis ouvrir http://localhost:3000 dans un navigateur.

Si le port 3000 est déjà pris, on en choisit un autre : `node server.mjs 3001`.

Pour arrêter : `Ctrl+C` dans le terminal.

## Ce que fait l'application

- **Réparations** : les vélos présents à l'atelier, rangés par état (Diagnostic, Attente pièce, Prêt à récupérer). Chaque fiche donne le client, le vélo, la panne, le nombre de jours passés à l'atelier, et signale les retards. Un vélo est en retard quand la date promise au client est dépassée et qu'il n'est pas encore prêt.
- **Une réparation** : son historique, la pièce attendue et son délai chez le fournisseur, et un message proposé pour le client. On le relit, on le corrige si besoin, puis on l'envoie avec « Prévenir le client ». Un bouton fait passer la réparation à l'état suivant.
- **Journal des messages** : tout ce qui est parti, à qui, quand, et si le message a bien été remis.

Aucun SMS n'est réellement envoyé : le serveur les note dans le journal et les affiche dans le terminal.

## Organisation du projet

```
server.mjs          le serveur : il sert l'application et l'API
api/                la fausse API
  index.mjs           les adresses et leurs réponses
  data.mjs            les données de démonstration
  quirks.mjs          les lenteurs et les pannes
public/             l'application
  index.html
  styles.css
  js/
    app.js            choisit l'écran selon l'adresse
    api.js            tous les appels à l'API
    board.js          l'écran des réparations
    detail.js         l'écran d'une réparation
    journal.js        le journal des messages
    repairs.js        les règles du métier (états, retard, téléphone)
    dates.js          lecture et affichage des dates
    dom.js            petite aide pour construire la page
```

L'application est en HTML, CSS et JavaScript, sans outil de construction ni dépendance : on modifie un fichier, on recharge la page.

L'API représente des systèmes qui n'appartiennent pas à l'atelier : sa base de réparations, le fournisseur de pièces et le prestataire SMS. On ne la modifie pas (ni `api/`, ni `server.mjs`). Comme dans la vraie vie, c'est à l'application de s'y adapter.

## L'API

Toutes les adresses commencent par `/api`. Les réponses sont en JSON. En cas d'erreur, le corps contient `{ "error": "explication" }`.

### Base de réparations

| Adresse | Rôle |
| --- | --- |
| `GET /api/repairs` | Toutes les réparations, sans leur historique |
| `GET /api/repairs/:id` | Une réparation, avec son historique |
| `POST /api/repairs/:id/advance` | Passe la réparation à l'état suivant et la renvoie |
| `GET /api/repairs/:id/message` | Propose un message pour le client |

Une réparation :

```json
{
  "id": 1040,
  "client": { "name": "Maëlle Le Goff", "phone": "06 39 98 05 12" },
  "bike": "Vélo cargo longtail gris",
  "problem": "Contrôleur moteur grillé après un trajet sous une forte pluie.",
  "state": "attente_piece",
  "receivedAt": "2026-12-02T08:40:00Z",
  "promisedOn": "2026-12-12",
  "partOrder": "CMD-48262",
  "history": [
    { "at": "2026-12-02T08:40:00Z", "label": "Vélo déposé au comptoir" }
  ]
}
```

- `state` vaut `diagnostic`, `attente_piece`, `pret` ou `rendu`. On avance toujours dans cet ordre. Une réparation `rendu` ne peut plus avancer (réponse 409).
- `receivedAt` et `history[].at` sont des instants au format ISO 8601, en temps universel.
- `promisedOn` est la date promise au client : un jour, sans heure.
- `partOrder` est le numéro de commande chez le fournisseur, ou `null` s'il n'y a pas de pièce.
- `history` n'est présent que dans la réponse de `GET /api/repairs/:id` et de `advance`.

Un message proposé :

```json
{ "repairId": 1040, "state": "attente_piece", "text": "Bonjour Madame Le Goff, ..." }
```

`state` indique pour quel état le texte a été rédigé.

### Fournisseur de pièces

| Adresse | Rôle |
| --- | --- |
| `GET /api/parts/:order` | L'état d'une commande de pièce |

```json
{
  "order": "CMD-48262",
  "part": "Contrôleur moteur 48 V",
  "status": "expediee",
  "orderedOn": "03/12/2026",
  "expectedOn": "12/12/2026",
  "delayDays": 0,
  "deliveredOn": null
}
```

- `status` vaut `en_commande`, `expediee`, `retardee` ou `livree`.
- `expectedOn` est la date de livraison prévue à ce jour. `delayDays` est le retard annoncé par le fournisseur par rapport à sa première estimation, déjà compris dans `expectedOn`.
- `deliveredOn` vaut `null` tant que la pièce n'est pas livrée.

### Prestataire SMS

| Adresse | Rôle |
| --- | --- |
| `POST /api/sms` | Envoie un message |
| `GET /api/sms` | Tous les messages envoyés, du plus ancien au plus récent |

Pour envoyer :

```json
{ "to": "06 39 98 05 12", "text": "Bonjour Madame Le Goff, ...", "reference": "1040" }
```

- `to` : un numéro français, écrit comme on veut (`06 39 98 05 12`, `0639980512`, `+33 6 39 98 05 12`).
- `text` : 480 caractères au plus.
- `reference` : facultatif, un texte libre que le prestataire rend tel quel. L'application y met le numéro de la réparation.

La réponse, qui est aussi la forme d'une ligne du journal :

```json
{
  "id": "sms_0007",
  "to": "+33639980512",
  "text": "Bonjour Madame Le Goff, ...",
  "reference": "1040",
  "sentAt": "2026-12-11T09:14:03.120Z",
  "status": "delivered",
  "error": null
}
```

`status` vaut `delivered` ou `failed`. Quand il vaut `failed`, `error` dit pourquoi.

### Limites connues

Ces systèmes ont les défauts de leurs équivalents réels. Ils ne seront pas corrigés.

- **Lenteur.** Un appel prend en général entre 0,1 et 0,5 seconde. Environ un appel sur six prend de 3 à 6 secondes.
- **Pannes.** Environ un appel sur douze échoue avec une réponse 503. Dans ce cas rien n'a été fait : on peut refaire le même appel sans risque.
- **Deux formats de date.** La base de réparations et le prestataire SMS écrivent leurs dates au format ISO 8601 (`2026-12-02T08:40:00Z`, ou `2026-12-12` pour un jour seul). Le fournisseur écrit les siennes à la française : `03/12/2026` est le 3 décembre.
- **Téléphone.** Le numéro est saisi à la main au comptoir : son écriture varie d'une fiche à l'autre, il peut manquer (`null`), et rien ne garantit que ce soit un mobile.
- **SMS accepté mais non remis.** `POST /api/sms` répond 200 dès que la demande est bien formée, même si le message n'est pas parti : ligne fixe, ou refus de l'opérateur (environ un envoi sur sept). Seul `status` fait foi. Une demande mal formée (numéro illisible, texte vide ou trop long) reçoit une réponse 400 et n'apparaît pas dans le journal.
- **Message proposé hors sujet.** Environ une fois sur cinq, le texte proposé est rédigé pour un autre état que celui de la réparation. Le champ `state` de la réponse le dit. Redemander une proposition en donne en général une bonne.
- **Fournisseur.** `expectedOn` peut être dépassée sans que `status` ait changé : le fournisseur ne met pas toujours ses commandes à jour.

### Rejouer une situation

Rien n'est vraiment aléatoire. Le comportement d'un appel dépend de son adresse et de son rang : le troisième `GET /api/repairs` depuis le démarrage se comporte toujours de la même façon. Chaque réponse porte un en-tête `X-Appel` qui donne ce rang, par exemple `GET /api/repairs #3`.

Pour repartir de zéro (données et rangs), au choix :

- le lien « Tout remettre à zéro » en bas de l'application ;
- `POST /api/reset` ;
- arrêter puis relancer le serveur.

Les dates des données sont recalculées par rapport à la date du jour. Au premier appel d'une nouvelle journée, le serveur repart de lui-même de zéro.
