# Blog & CMS API

A REST API built with Express, MongoDB and TypeScript. It serves two clients:

- **the blog**, which readers use to browse published posts and filter them by hashtag;
- **the CMS**, which editors use to write, edit, publish and delete posts.

## Try it live

**[wink.tomrhodes.it](https://wink.tomrhodes.it)** runs this API, with a test page for every endpoint. It shows the exact request and the response, and the CMS token is filled in for you (untick it to see a 401). Click any post id in a response to use it in the next request.

The demo starts with some sample posts and goes back to them every night at 4:00 (Rome time), so feel free to create, edit and delete. You can also call it straight from a terminal:

```bash
curl "https://wink.tomrhodes.it/api/posts?hashtags=api,rest&match=all"
```

## Quick start

You need Node.js 22+ and either Docker or a local MongoDB.

```bash
npm install
cp .env.example .env        # the defaults work as they are
docker compose up -d        # starts MongoDB on localhost:27017
npm run seed                # optional: fill the blog with the sample posts
npm run dev                 # API and test page on http://localhost:3000
```

For production: `npm run build && npm start`.

## Authentication

There's no login system (as the brief asked). Every CMS call must send this hardcoded token:

```
Authorization: Bearer wink-cms-demo-token
```

You can change it with `CMS_TOKEN` in `.env`. The blog routes are public and need no token.

## Endpoints

### Blog (public)

| Method | Path | What it does |
|---|---|---|
| `GET` | `/api/posts` | Published posts, newest first, paged |
| `GET` | `/api/posts/:id` | One published post |

### CMS (token required)

| Method | Path | What it does | Success |
|---|---|---|---|
| `GET` | `/api/cms/posts` | All posts, drafts included | 200 |
| `GET` | `/api/cms/posts/:id` | One post, whatever its status | 200 |
| `POST` | `/api/cms/posts` | Create a post | 201 + `Location` |
| `PATCH` | `/api/cms/posts/:id` | Change title, body and/or hashtags | 200 |
| `POST` | `/api/cms/posts/:id/publish` | Publish a post | 200 |
| `DELETE` | `/api/cms/posts/:id` | Delete a post | 204 |

`GET /health` answers `{ "status": "ok" }` for uptime checks.

### List parameters

Both list endpoints accept these query parameters:

| Parameter | Example | Meaning |
|---|---|---|
| `hashtags` | `?hashtags=node,express` | Posts tagged with these. Comma-separated or repeated (`?hashtags=node&hashtags=express`). |
| `match` | `?match=all` | `any` (default): at least one of the tags. `all`: every one of them. |
| `page` | `?page=2` | Page number, from 1 (default 1). |
| `limit` | `?limit=20` | Posts per page, 1–50 (default 10). |
| `status` | `?status=draft` | **CMS only**: `draft` or `published`. |

List responses look like this:

```json
{
  "data": [ { "id": "…", "title": "…", "…": "…" } ],
  "pagination": { "page": 1, "limit": 10, "totalItems": 23, "totalPages": 3 }
}
```

### A post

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

### Examples

```bash
TOKEN="Authorization: Bearer wink-cms-demo-token"

# Create a draft
curl -X POST localhost:3000/api/cms/posts -H "$TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Hello world","body":"My first post.","hashtags":["#Intro","news"]}'

# Publish it (use the id from the response above)
curl -X POST localhost:3000/api/cms/posts/<id>/publish -H "$TOKEN"

# Read it as a blog visitor, filtering by hashtag
curl "localhost:3000/api/posts?hashtags=intro"
```

### Errors

Every error has the same shape, with `details` when there's something specific to fix:

```json
{
  "error": {
    "message": "Invalid request",
    "details": [ { "field": "title", "problem": "Title cannot be empty" } ]
  }
}
```

| Status | When |
|---|---|
| 400 | Invalid input, malformed id, broken JSON, unknown fields |
| 401 | Missing or wrong CMS token |
| 404 | The post doesn't exist (or, on the blog, isn't published yet) |
| 413 | Request body over 100 KB |
| 429 | Over the request limit (120 a minute per visitor) |
| 500 | Something broke on our side (logged, never shown in detail) |

## Decisions and implicit requirements

The brief leaves some things unsaid. This is how I read them:

- **Two audiences, two sets of routes.** Reading is public, but creating, publishing and deleting clearly shouldn't be. So the CMS routes live under `/api/cms` behind the token, and the blog routes under `/api/posts`.
- **Drafts never reach readers.** The blog list only shows published posts, and a draft's id answers 404 on the blog, exactly as if it didn't exist.
- **The author can't be chosen.** It's always Brian Fox. The model sets it and won't let it change, and a request that sends an `author` field is refused with 400 rather than silently ignored.
- **Status on creation.** The brief lists status among the fields you create a post with, defaulting to draft, so `POST` accepts an optional `status`. After that, publishing has its own endpoint. `PATCH` only changes content, which keeps "publish" a single, explicit action.
- **Publishing is safe to repeat.** Publishing an already published post changes nothing and keeps the original `publishedAt`.
- **Hashtags are normalised.** `#NodeJS`, `nodejs` and ` NodeJS ` are the same tag: stored lowercase, without `#`, without duplicates. The same function cleans the filter, so searching always matches what was saved. Tags may only contain letters (any language), numbers and underscores.
- **Lists are paged.** A blog will outgrow a single response, so lists return a page plus the totals a paginator needs.
- **There's an edit endpoint.** It isn't in the brief, but a CMS that can't fix a typo isn't much of a CMS.
- **Deletion is permanent.** The brief says "delete", so posts are removed rather than hidden.
- **A public API needs a request limit.** Each visitor gets 120 API requests a minute, then 429s with the standard `RateLimit` headers. Behind nginx the API trusts the forwarded address, so the limit counts real visitors rather than nginx.

## Project structure

```
src/
  config.ts                  every fixed value and setting, in one place
  app.ts                     builds the Express app (no database, no port, easy to test)
  server.ts                  connects to MongoDB and starts listening
  errors/HttpError.ts        an error that knows its HTTP status
  seed.ts                    resets the blog to the sample posts (npm run seed)
  demo/samplePosts.ts        the sample posts
  middleware/
    requireCmsToken.ts       the CMS token check
    limitRequests.ts         the request limit per visitor
    handleErrors.ts          turns any error into a JSON response
  posts/
    post.model.ts            the MongoDB schema
    post.schemas.ts          what clients may send (Zod)
    post.service.ts          what can be done with posts
    hashtags.ts              hashtag rules
    publicPosts.routes.ts    blog routes
    cmsPosts.routes.ts       CMS routes
public/                      the test page: plain HTML, CSS and JavaScript, no build
  endpoints.js               every endpoint described once, as data; the page builds its forms from it
deploy/                      putting it on a server (see "Deploying")
tests/
  unit/                      no database needed
  integration/               real API and in-memory MongoDB
```

Routes read and check the request, then call the service. The service talks to the database. Each rule has exactly one home. For example, "a published post has a publish date" lives in a single function in `post.service.ts`.

## Tests

```bash
npm test            # everything
npm run test:unit   # just the tests that need no database
```

Integration tests use [mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server), which downloads a MongoDB binary on the first run. That run takes a minute; later runs are quick. No Docker is needed for tests.

## Deploying

The live demo runs on an Ubuntu VPS with nginx. From a checkout of this repo, on a computer with Node:

```bash
deploy/deploy.sh you@your-vps [ssh-port]
```

It builds the API locally, copies it up, then runs `deploy/on-the-server.sh` there with sudo:

1. It checks for Node 22+.
2. The first time, it installs MongoDB 8.0 from MongoDB's own repository. On Ubuntu releases newer than 24.04, which MongoDB doesn't publish packages for yet, it uses the 24.04 packages. MongoDB listens only on 127.0.0.1.
3. It copies the API into `/opt/wink-blog` and runs it as its own system user.
4. It sets up two systemd units: one for the API, and a timer that resets the sample posts every night.
5. The first time, it adds the nginx site. On every run it makes sure there's an HTTPS certificate from certbot, so a failed attempt is retried next time.

Run it again to update. The settings live in one file, `deploy/wink-blog.env`, which both systemd units read.
