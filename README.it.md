[English](README.md) · **Italiano**

# API per blog e CMS

Un'API REST realizzata con Express, MongoDB e TypeScript. Serve due client:

- **il blog**, dove i lettori sfogliano i post pubblicati e li filtrano per hashtag;
- **il CMS**, dove la redazione scrive, modifica, pubblica e cancella i post.

## Provala dal vivo

**[wink.tomrhodes.it](https://wink.tomrhodes.it)** ospita questa API, con una pagina di prova per ogni endpoint. Mostra la richiesta esatta e la risposta, e il token del CMS è già inserito (togli la spunta per vedere un 401). Clicca su qualsiasi id di un post in una risposta per usarlo nella richiesta successiva.

La demo parte con alcuni post di esempio e torna a quelli ogni notte alle 4:00 (ora di Roma), quindi puoi creare, modificare e cancellare quello che vuoi. Puoi anche chiamarla direttamente da un terminale:

```bash
curl "https://wink.tomrhodes.it/api/posts?hashtags=api,rest&match=all"
```

## Per iniziare

Servono Node.js 22 o successivo e Docker oppure un MongoDB in locale.

```bash
npm install
cp .env.example .env        # i valori predefiniti vanno bene così
docker compose up -d        # avvia MongoDB su localhost:27017
npm run seed                # facoltativo: riempie il blog con i post di esempio
npm run dev                 # API e pagina di prova su http://localhost:3000
```

In produzione: `npm run build && npm start`.

## Autenticazione

Non c'è un sistema di login (come chiede la traccia). Ogni chiamata al CMS deve inviare questo token fisso:

```
Authorization: Bearer wink-cms-demo-token
```

Si può cambiare con `CMS_TOKEN` nel file `.env`. Le rotte del blog sono pubbliche e non richiedono il token.

## Endpoint

### Blog (pubblico)

| Metodo | Percorso | Cosa fa |
|---|---|---|
| `GET` | `/api/posts` | Post pubblicati, dal più recente, a pagine |
| `GET` | `/api/posts/:id` | Un post pubblicato |

### CMS (richiede il token)

| Metodo | Percorso | Cosa fa | Esito positivo |
|---|---|---|---|
| `GET` | `/api/cms/posts` | Tutti i post, bozze comprese | 200 |
| `GET` | `/api/cms/posts/:id` | Un post, qualunque sia il suo stato | 200 |
| `POST` | `/api/cms/posts` | Crea un post | 201 + `Location` |
| `PATCH` | `/api/cms/posts/:id` | Modifica titolo, testo e/o hashtag | 200 |
| `POST` | `/api/cms/posts/:id/publish` | Pubblica un post | 200 |
| `DELETE` | `/api/cms/posts/:id` | Cancella un post | 204 |

`GET /health` risponde `{ "status": "ok" }`, per i controlli di disponibilità.

### Parametri degli elenchi

Entrambi gli endpoint che restituiscono elenchi accettano questi parametri:

| Parametro | Esempio | Significato |
|---|---|---|
| `hashtags` | `?hashtags=node,express` | Post con questi hashtag. Separati da virgole o ripetuti (`?hashtags=node&hashtags=express`). |
| `match` | `?match=all` | `any` (predefinito): almeno uno degli hashtag. `all`: tutti. |
| `page` | `?page=2` | Numero di pagina, da 1 (predefinito 1). |
| `limit` | `?limit=20` | Post per pagina, da 1 a 50 (predefinito 10). |
| `status` | `?status=draft` | **Solo CMS**: `draft` (bozza) o `published` (pubblicato). |

Le risposte con un elenco hanno questa forma:

```json
{
  "data": [ { "id": "…", "title": "…", "…": "…" } ],
  "pagination": { "page": 1, "limit": 10, "totalItems": 23, "totalPages": 3 }
}
```

### Un post

```json
{
  "id": "6745c0d2e4b0a1f2c3d4e5f6",
  "title": "Hello world",
  "body": "My first post.",
  "hashtags": ["intro", "news"],
  "status": "published",
  "author": "Brian Fox",
  "publishedAt": "2026-11-25T18:00:00.000Z",
  "createdAt": "2026-11-25T17:45:00.000Z",
  "updatedAt": "2026-11-25T18:00:00.000Z"
}
```

### Esempi

```bash
TOKEN="Authorization: Bearer wink-cms-demo-token"

# Crea una bozza
curl -X POST localhost:3000/api/cms/posts -H "$TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Hello world","body":"My first post.","hashtags":["#Intro","news"]}'

# Pubblicala (usa l'id della risposta qui sopra)
curl -X POST localhost:3000/api/cms/posts/<id>/publish -H "$TOKEN"

# Leggila come un visitatore del blog, filtrando per hashtag
curl "localhost:3000/api/posts?hashtags=intro"
```

### Errori

Ogni errore ha la stessa forma, con `details` quando c'è qualcosa di preciso da correggere:

```json
{
  "error": {
    "message": "Invalid request",
    "details": [ { "field": "title", "problem": "Title cannot be empty" } ]
  }
}
```

I messaggi dell'API sono in inglese.

| Stato | Quando |
|---|---|
| 400 | Dati non validi, id malformato, JSON rotto, campi sconosciuti |
| 401 | Token del CMS mancante o sbagliato |
| 404 | Il post non esiste (oppure, sul blog, non è ancora pubblicato) |
| 413 | Corpo della richiesta oltre i 100 KB |
| 429 | Superato il limite di richieste (120 al minuto per visitatore) |
| 500 | Qualcosa si è rotto da parte nostra (registrato nei log, mai mostrato nel dettaglio) |

## Scelte e requisiti impliciti

La traccia lascia alcune cose non dette. Ecco come le ho interpretate:

- **Due tipi di utenti, due gruppi di rotte.** Leggere è pubblico, ma creare, pubblicare e cancellare chiaramente no. Per questo le rotte del CMS stanno sotto `/api/cms`, protette dal token, e quelle del blog sotto `/api/posts`.
- **Le bozze non arrivano mai ai lettori.** L'elenco del blog mostra solo i post pubblicati, e l'id di una bozza risponde 404 sul blog, esattamente come se non esistesse.
- **L'autore non si può scegliere.** È sempre Brian Fox. Lo imposta il modello, che non permette di cambiarlo, e una richiesta che invia un campo `author` viene rifiutata con un 400, invece di essere ignorata in silenzio.
- **Lo stato alla creazione.** La traccia elenca lo stato tra i campi con cui si crea un post, con bozza come valore predefinito, quindi `POST` accetta uno `status` facoltativo. Dopo, la pubblicazione ha il suo endpoint. `PATCH` modifica solo il contenuto, così "pubblica" resta un'azione unica ed esplicita.
- **Pubblicare due volte non fa danni.** Pubblicare un post già pubblicato non cambia niente e mantiene il `publishedAt` originale.
- **Gli hashtag vengono normalizzati.** `#NodeJS`, `nodejs` e ` NodeJS ` sono lo stesso hashtag: salvato in minuscolo, senza `#` e senza doppioni. La stessa funzione pulisce il filtro, così la ricerca corrisponde sempre a quello che è stato salvato. Gli hashtag possono contenere solo lettere (di qualsiasi lingua), numeri e trattini bassi.
- **Gli elenchi sono a pagine.** Un blog presto non sta più in una sola risposta, quindi gli elenchi restituiscono una pagina più i totali che servono a un paginatore.
- **C'è un endpoint per modificare.** Non è nella traccia, ma un CMS che non permette di correggere un refuso non è un granché come CMS.
- **La cancellazione è definitiva.** La traccia dice "cancellare", quindi i post vengono eliminati, non nascosti.
- **Un'API pubblica ha bisogno di un limite di richieste.** Ogni visitatore ha 120 richieste all'API al minuto, poi riceve dei 429 con gli header standard `RateLimit`. Dietro nginx l'API si fida dell'indirizzo inoltrato, così il limite conta i visitatori veri e non nginx.

## Struttura del progetto

```
src/
  config.ts                  ogni valore fisso e impostazione, in un unico posto
  app.ts                     costruisce l'app Express (senza database né porta: facile da testare)
  server.ts                  si collega a MongoDB e si mette in ascolto
  errors/HttpError.ts        un errore che conosce il proprio stato HTTP
  seed.ts                    riporta il blog ai post di esempio (npm run seed)
  demo/samplePosts.ts        i post di esempio
  middleware/
    requireCmsToken.ts       il controllo del token del CMS
    limitRequests.ts         il limite di richieste per visitatore
    handleErrors.ts          trasforma qualsiasi errore in una risposta JSON
  posts/
    post.model.ts            lo schema MongoDB
    post.schemas.ts          cosa possono inviare i client (Zod)
    post.service.ts          cosa si può fare con i post
    hashtags.ts              le regole degli hashtag
    publicPosts.routes.ts    le rotte del blog
    cmsPosts.routes.ts       le rotte del CMS
public/                      la pagina di prova: HTML, CSS e JavaScript semplici, senza build
  endpoints.js               ogni endpoint descritto una volta sola, come dati; la pagina ne ricava i moduli
deploy/                      la messa online su un server (vedi "Messa online")
tests/
  unit/                      non serve un database
  integration/               API vera e MongoDB in memoria
```

Le rotte leggono e controllano la richiesta, poi chiamano il servizio. Il servizio parla con il database. Ogni regola ha un solo posto in cui vive. Per esempio, "un post pubblicato ha una data di pubblicazione" sta in un'unica funzione in `post.service.ts`.

## Test

```bash
npm test            # tutti
npm run test:unit   # solo i test che non hanno bisogno del database
```

I test di integrazione usano [mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server), che la prima volta scarica un eseguibile di MongoDB. Quella prima esecuzione richiede un minuto; le successive sono veloci. Per i test non serve Docker.

## Messa online

La demo gira su un VPS Ubuntu con nginx. Da una copia di questo repository, su un computer con Node:

```bash
deploy/deploy.sh tu@il-tuo-vps [porta-ssh]
```

Lo script compila l'API in locale, la copia sul server e poi lì esegue `deploy/on-the-server.sh` con sudo:

1. Controlla che ci sia Node 22 o successivo.
2. La prima volta installa MongoDB 9.0 dal repository ufficiale di MongoDB, per Ubuntu 26.04, 24.04 o 22.04. MongoDB ascolta solo su 127.0.0.1.
3. Copia l'API in `/opt/wink-blog` e la fa girare con un proprio utente di sistema.
4. Configura due unità systemd: una per l'API e un timer che ripristina i post di esempio ogni notte.
5. La prima volta aggiunge il sito in nginx. A ogni esecuzione si assicura che ci sia un certificato HTTPS di certbot, così un tentativo fallito viene ripetuto la volta successiva.

Per aggiornare basta rilanciarlo. Le impostazioni stanno in un unico file, `deploy/wink-blog.env`, che leggono entrambe le unità systemd.
