/* global SwaggerUIBundle */
const stats = document.querySelector("#stats");
const search = document.querySelector("#search");
const nav = document.querySelector("nav");

async function start() {
  const response = await fetch("./openapi.json");
  if (!response.ok) throw new Error("Cannot load OpenAPI");
  const spec = await response.json();
  document.querySelector("#version").textContent = "v" + spec.info.version;

  // The download describes the real API. The embedded viewer only targets local fixtures.
  spec.servers = [{ url: location.origin, description: "Read-only examples" }];
  delete spec.components.securitySchemes;
  delete spec.security;
  const examples = [];
  const operations = [];
  for (const [path, methods] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      const auth = operation.security;
      const cookie = auth?.[0]?.refreshCookie ? "universe_refresh" : "universe_access";
      const requirement = auth?.length === 0 ? "No access cookie required." : "Requires the `" + cookie + "` cookie.";
      operation.description = [operation.description, "**Live API** · " + requirement].filter(Boolean).join("\n\n");
      delete operation.security;
      const tag = operation.tags[0];
      const keywords = [method, path, operation.summary, tag, operation.description,
        ...operation.parameters.flatMap(p => p.schema.enum ?? [])].join(" ").toLowerCase();
      operations.push({ method, path, operation, tag, keywords });
      if (method === "get") {
        const isImage = Boolean(operation.responses[200].content["image/jpeg"]);
        if (isImage) operation.description += "\n\nThe demo always serves a sample JPEG of books.";
        examples.push({
          variables: operation.parameters.filter(p => p.in === "path").length,
          pattern: new RegExp("^" + path.replace(/\{\w+\}/g, "[^/]+") + "$"),
          file: new URL("./examples/" + operation.operationId + (isImage ? ".jpg" : ".json"), location.href).href,
        });
      }
    }
  }

  // Match literal paths such as /chats/groups before /chats/{username}.
  examples.sort((a, b) => a.variables - b.variables);
  const viewer = SwaggerUIBundle({
    dom_id: "#swagger-ui",
    spec,
    deepLinking: true,
    validatorUrl: null,
    defaultModelsExpandDepth: -1,
    supportedSubmitMethods: ["get"],
    requestInterceptor(request) {
      const url = new URL(request.url, location.href);
      const fixture = examples.find(entry => entry.pattern.test(url.pathname));
      if (request.method.toUpperCase() !== "GET" || url.origin !== location.origin || !fixture) {
        throw new Error("Only local example requests are allowed.");
      }
      request.url = fixture.file;
      request.credentials = "omit";
      return request;
    },
  });

  function show(results) {
    const counts = new Map();
    for (const { tag } of results) counts.set(tag, (counts.get(tag) || 0) + 1);
    const total = results.length === operations.length ? "" : " of " + operations.length;
    const routes = new Set(results.map(item => item.path)).size;
    stats.textContent = routes + " route" + (routes === 1 ? "" : "s") + " · " + results.length + total + " operations · " +
      counts.size + " API group" + (counts.size === 1 ? "" : "s") + " · OpenAPI " + spec.openapi;
    nav.replaceChildren();
    for (const [tag, count] of counts) {
      const link = document.createElement("a");
      link.href = "#/" + tag;
      link.textContent = tag;
      const badge = document.createElement("span");
      badge.textContent = count;
      link.append(badge);
      link.addEventListener("click", () => {
        const heading = document.getElementById("operations-tag-" + tag);
        if (heading?.getAttribute("data-is-open") === "false") heading.click();
        heading?.scrollIntoView();
      });
      nav.append(link);
    }
    document.querySelector("#empty").hidden = results.length > 0;
    document.querySelector("#swagger-ui").hidden = results.length === 0;
  }

  search.disabled = false;
  const methods = new Set(operations.map(item => item.method));
  search.addEventListener("input", () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    const results = operations.filter(item => terms.every(term =>
      methods.has(term) ? item.method === term : item.keywords.includes(term)));
    const paths = {};
    for (const { path, method, operation } of results) (paths[path] ??= {})[method] = operation;
    viewer.specActions.updateJsonSpec({ ...spec, paths });
    show(results);
  });
  show(operations);
}

start().catch(error => {
  stats.textContent = "Unable to load Swagger UI. Refresh the page or download OpenAPI above.";
  console.error(error);
});
