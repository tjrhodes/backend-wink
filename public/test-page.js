/**
 * The test page: builds a form for every endpoint (from endpoints.js), sends
 * it with fetch, and shows the exact request and the response side by side.
 *
 * Any post id in a response can be clicked to use it for the single-post
 * requests, and the id of a post just created or read is picked up by itself.
 */
import { ENDPOINTS, FIELDS } from "./endpoints.js";

const page = {
  token: document.querySelector("#cms-token"),
  sendToken: document.querySelector("#send-token"),
  postId: document.querySelector("#post-id"),
  requestView: document.querySelector("#request-view"),
  responseView: document.querySelector("#response-view"),
  responseStatus: document.querySelector("#response-status"),
};

for (const endpoint of ENDPOINTS) document.querySelector(`#${endpoint.group}-endpoints`).append(cardFor(endpoint));
page.responseView.addEventListener("click", usePostIdClicked);

/* ---------- building the forms ---------- */

/** One card per endpoint: its method, path and purpose, its fields, and a Send button. */
function cardFor(endpoint) {
  const card = element("form", "endpoint");
  card.append(headingFor(endpoint), element("p", "describe", endpoint.describe), fieldsFor(endpoint), sendButton());
  card.addEventListener("submit", (event) => {
    event.preventDefault();
    void send(endpoint, card);
  });
  return card;
}

function headingFor(endpoint) {
  const heading = element("div", "endpoint-head");
  const method = element("span", `method ${endpoint.method}`, endpoint.method);
  heading.append(method, element("h3", "", endpoint.title), element("code", "path", endpoint.path));
  return heading;
}

/** The address fields first, then the body fields. */
function fieldsFor(endpoint) {
  const fields = element("div", "fields");
  for (const name of [...(endpoint.query ?? []), ...(endpoint.body ?? [])]) fields.append(fieldFor(name));
  return fields;
}

function fieldFor(name) {
  const { label, wide } = FIELDS[name];
  const wrapper = element("label", wide ? "field wide" : "field");
  wrapper.append(element("span", "label", label), inputFor(name));
  return wrapper;
}

/** A drop-down for fields with set choices, a text area for long text, a plain input otherwise. */
function inputFor(name) {
  const { choices, multiline, type = "text", placeholder = "" } = FIELDS[name];
  if (choices) return dropDown(name, choices);
  const input = element(multiline ? "textarea" : "input");
  Object.assign(input, { name, placeholder }, multiline ? {} : { type });
  return input;
}

/** An empty choice means "don't send this field", so the API's default applies. */
function dropDown(name, choices) {
  const select = element("select");
  select.name = name;
  for (const choice of choices) select.append(new Option(choice || "(not sent)", choice));
  return select;
}

function sendButton() {
  const button = element("button", "button", "Send");
  button.type = "submit";
  return button;
}

/* ---------- building and sending a request ---------- */

async function send(endpoint, form) {
  if (endpoint.path.includes(":id") && !page.postId.value.trim()) return askForPostId();
  const request = requestFor(endpoint, form);
  showRequest(request);
  showStatus("Waiting…", "waiting");
  const started = performance.now();
  try {
    const response = await fetch(request.url, request);
    showResponse(request, response, await bodyOf(response), Math.round(performance.now() - started));
  } catch {
    showStatus("No answer", "problem");
    page.responseView.textContent = "The API couldn't be reached.";
  }
}

/** Turns a filled-in form into { method, url, headers, body }, leaving out empty fields. */
function requestFor(endpoint, form) {
  const values = Object.fromEntries(new FormData(form));
  const headers = headersFor(endpoint);
  if (!endpoint.body) return { method: endpoint.method, url: addressFor(endpoint, values), headers };
  headers["Content-Type"] = "application/json";
  return { method: endpoint.method, url: addressFor(endpoint, values), headers, body: bodyFor(endpoint, values) };
}

/** The path with the post id filled in, plus any address fields: /api/posts?hashtags=api */
function addressFor(endpoint, values) {
  const path = endpoint.path.replace(":id", encodeURIComponent(page.postId.value.trim()));
  const query = new URLSearchParams(filledIn(endpoint.query, values));
  return query.size > 0 ? `${path}?${query}` : path;
}

/** The JSON body. Hashtags are typed as "api, rest" and sent as ["api", "rest"]. */
function bodyFor(endpoint, values) {
  const body = filledIn(endpoint.body, values);
  if (body.hashtags !== undefined) body.hashtags = body.hashtags.split(",").map((tag) => tag.trim()).filter(Boolean);
  return JSON.stringify(body);
}

/** Only the fields that have something in them. */
function filledIn(names = [], values) {
  const filledNames = names.filter((name) => values[name]?.trim());
  return Object.fromEntries(filledNames.map((name) => [name, values[name].trim()]));
}

/** The CMS's requests carry the token, unless it's switched off to show the 401. */
function headersFor(endpoint) {
  const sendsToken = endpoint.group === "cms" && page.sendToken.checked;
  return sendsToken ? { Authorization: `Bearer ${page.token.value.trim()}` } : {};
}

/** A 204 has no body; everything else from this API is JSON. */
async function bodyOf(response) {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/* ---------- showing the request and the response ---------- */

function showRequest({ method, url, headers, body }) {
  const headerLines = Object.entries(headers).map(([name, value]) => `${name}: ${value}`);
  const lines = [`${method} ${location.origin}${url}`, ...headerLines].map(escapeHtml).join("\n");
  page.requestView.innerHTML = body ? `${lines}\n\n${highlightJson(JSON.parse(body))}` : lines;
}

function showResponse(request, response, body, milliseconds) {
  showStatus(`${response.status} ${response.statusText} · ${milliseconds} ms`, response.ok ? "ok" : "problem");
  const deletedPostId = request.method === "DELETE" && response.status === 204 ? page.postId.value.trim() : null;
  page.responseView.innerHTML = body === undefined ? escapeHtml(explainNoContent(deletedPostId)) : highlightJson(body);
  // A deleted post's id is no use any more; any other post that comes back is ready for the next request.
  if (deletedPostId) forgetPostId();
  else if (body?.id) usePostId(body.id);
  // On a phone the response is below the forms: bring it into view.
  if (!matchMedia("(min-width: 960px)").matches) page.responseView.scrollIntoView({ behavior: "smooth" });
}

/**
 * A response with no body is a success that has nothing to send back (204).
 * Say so in words, so it can't be mistaken for "nothing happened".
 */
function explainNoContent(deletedPostId) {
  const meaning = "204 No Content means it worked, and there is nothing to send back.";
  if (!deletedPostId) return meaning;
  return `Post ${deletedPostId} deleted.\n\n${meaning} Reading or deleting it again now answers 404 Not Found.`;
}

function showStatus(text, kind) {
  page.responseStatus.className = `status ${kind}`;
  page.responseStatus.textContent = text;
}

function askForPostId() {
  page.requestView.textContent = "This request needs a post id: fill one in above, or click an id in a response.";
  page.postId.focus();
  flash(page.postId);
}

/* ---------- post ids ---------- */

function usePostIdClicked(event) {
  const clickedId = event.target.closest(".post-id");
  if (clickedId) usePostId(clickedId.dataset.id);
}

function forgetPostId() {
  page.postId.value = "";
  flash(page.postId);
}

function usePostId(postId) {
  page.postId.value = postId;
  flash(page.postId);
}

/* ---------- small helpers ---------- */

/**
 * Pretty JSON with colours. Every post id becomes a button that puts it in
 * the post id field. The text is escaped first, so a post can't inject HTML.
 */
function highlightJson(value) {
  let nextStringIsPostId = false;
  const tokens = /("(?:\\.|[^"\\])*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi;
  return escapeHtml(JSON.stringify(value, null, 2)).replace(tokens, (token, text, colon) => {
    if (colon) {
      nextStringIsPostId = text === '"id"';
      return wrap("key", text) + colon;
    }
    if (text && nextStringIsPostId) {
      nextStringIsPostId = false;
      return postIdButton(text);
    }
    return wrap(kindOf(token, text), token);
  });
}

/** Strings, numbers, and true / false / null each get their own colour. */
function kindOf(token, text) {
  if (text) return "text";
  return /^[tfn]/i.test(token) ? "literal" : "number";
}

function wrap(kind, text) {
  return `<span class="${kind}">${text}</span>`;
}

/** Post ids are MongoDB ids (hexadecimal only), so they're safe in an attribute. */
function postIdButton(quotedId) {
  const postId = quotedId.replaceAll('"', "");
  if (!/^[a-f\d]+$/i.test(postId)) return wrap("text", quotedId);
  return `<button type="button" class="post-id" data-id="${postId}" title="Use this post id">${quotedId}</button>`;
}

/** Makes text safe to put in the page as HTML: no tags can sneak in. */
function escapeHtml(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** A short lichen glow, to show a field just changed. */
function flash(field) {
  field.classList.remove("flash");
  void field.offsetWidth; // restart the animation
  field.classList.add("flash");
}

function element(tag, className = "", text) {
  const created = document.createElement(tag);
  if (className) created.className = className;
  if (text !== undefined) created.textContent = text;
  return created;
}
