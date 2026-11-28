const $ = (id) => document.getElementById(id);
let controller;
function message(role, content) {
  const row = document.createElement("div");
  row.className = "message";
  const select = document.createElement("select");
  for (const r of ["system", "user", "assistant", "tool"])
    select.add(new Option(r, r));
  select.value = role;
  const area = document.createElement("textarea");
  area.rows = 3;
  area.value = content;
  area.oninput = () => {
    try {
      const b = JSON.parse($("body").value);
      b.messages = [...$("messages").children].map((r) => ({
        role: r.querySelector("select").value,
        content: r.querySelector("textarea").value,
      }));
      $("body").value = JSON.stringify(b, null, 2);
    } catch {}
  };
  select.onchange = () => area.oninput();
  const remove = document.createElement("button");
  remove.textContent = "Remove";
  remove.onclick = () => {
    row.remove();
    area.oninput();
  };
  row.append(select, remove, area);
  $("messages").append(row);
}
message("system", "Answer in Russian. Be concise.");
message("user", "Чем ate отличается от finished eating?");
function build() {
  const path = $("endpoint").value,
    m = $("model").value;
  let b = { model: m, stream: $("stream").checked };
  if (path.includes("chat"))
    b.messages = [...$("messages").children].map((r) => ({
      role: r.querySelector("select").value,
      content: r.querySelector("textarea").value,
    }));
  else b.prompt = $("prompt").value;
  if (path.startsWith("/v1")) {
    b.temperature = +$("temp").value;
    b.max_tokens = +$("tokens").value;
  } else {
    b.think = $("think").checked;
    b.options = {
      temperature: +$("temp").value,
      num_predict: +$("tokens").value,
    };
    if (path === "/api/generate") b.raw = $("raw").checked;
  }
  if (path === "/api/show") b = { model: m };
  if (path === "/api/embed") b = { model: m, input: $("prompt").value };
  $("body").value = JSON.stringify(b, null, 2);
}
$("endpoint").onchange = () => {
  $("thinkLabel").hidden = $("endpoint").value.startsWith("/v1");
  const chat = $("endpoint").value.includes("chat");
  $("messages").hidden = $("add").hidden = !chat;
  $("promptArea").hidden = chat;
  $("rawLabel").hidden = $("endpoint").value != "/api/generate";
  build();
};
$("add").onclick = () => {
  message("user", "");
  $("messages").lastChild.querySelector("textarea").oninput();
};
async function models() {
  try {
    const res = await fetch("/api/tags");
    if (!res.ok) throw Error(await res.text());
    const data = await res.json(),
      old = $("model").value;
    $("model").replaceChildren();
    for (const m of data.models) $("model").add(new Option(m.name, m.name));
    if (old) $("model").value = old;
    if (!$("body").value) build();
  } catch (e) {
    $("status").textContent = e.message;
  }
}
$("refresh").onclick = models;
$("model").onchange = () => {
  try {
    const b = JSON.parse($("body").value);
    b.model = $("model").value;
    $("body").value = JSON.stringify(b, null, 2);
  } catch {
    $("status").textContent =
      "JSON is invalid. Update the model in the editor manually.";
  }
};
// Patch individual options without discarding manually edited messages or tools.
function patchRequest(change) {
  try {
    const body = JSON.parse($("body").value);
    change(body);
    $("body").value = JSON.stringify(body, null, 2);
  } catch (e) {
    $("status").textContent =
      "Cannot update request: fix the JSON first. " + e.message;
    syncOptions();
  }
}
function syncOptions() {
  try {
    const b = JSON.parse($("body").value);
    $("stream").checked = b.stream !== false;
    $("raw").checked = b.raw === true;
    $("think").checked = b.think !== false;
    const opts = $("endpoint").value.startsWith("/v1") ? b : (b.options ?? {});
    if (opts.temperature !== undefined) $("temp").value = opts.temperature;
    const tokens = opts.max_tokens ?? opts.num_predict;
    if (tokens !== undefined) $("tokens").value = tokens;
  } catch {}
}
$("stream").onchange = () =>
  patchRequest((b) => {
    b.stream = $("stream").checked;
  });
$("think").onchange = () =>
  patchRequest((b) => {
    b.think = $("think").checked;
  });
$("raw").onchange = () =>
  patchRequest((b) => {
    b.raw = $("raw").checked;
  });
for (const id of ["temp", "tokens"])
  $(id).onchange = () =>
    patchRequest((b) => {
      const openAI = $("endpoint").value.startsWith("/v1");
      const opts = openAI ? b : (b.options ??= {});
      opts[
        id === "temp" ? "temperature" : openAI ? "max_tokens" : "num_predict"
      ] = +$(id).value;
    });
$("body").addEventListener("input", syncOptions);
$("format").onclick = () => {
  try {
    $("body").value = JSON.stringify(JSON.parse($("body").value), null, 2);
  } catch (e) {
    $("status").textContent = e.message;
  }
};
$("copyRequest").onclick = () => navigator.clipboard.writeText($("body").value);
let answer = "",
  reasoning = "",
  events = [],
  toolEvents = [],
  rawResponse = "",
  renderTimer;
function renderMarkdown() {
  for (const [id, value] of [
    ["text", answer],
    ["thinking", reasoning],
  ]) {
    const node = $(id);
    node.className = $("markdownToggle").checked ? "markdown" : "raw-text";
    if ($("markdownToggle").checked) node.innerHTML = safeMarkdown(value);
    else node.textContent = value;
  }
}
$("markdownToggle").onchange = renderMarkdown;
$("copyText").onclick = () => navigator.clipboard.writeText(answer);
function highlight(node, value) {
  const text = String(value),
    query = $("search").value.toLowerCase();
  if (!query) {
    node.append(document.createTextNode(text));
    return;
  }
  let pos = 0,
    at;
  while ((at = text.toLowerCase().indexOf(query, pos)) >= 0) {
    node.append(document.createTextNode(text.slice(pos, at)));
    const mark = document.createElement("mark");
    mark.textContent = text.slice(at, at + query.length);
    node.append(mark);
    pos = at + query.length;
  }
  node.append(document.createTextNode(text.slice(pos)));
}
function tree(value, key, depth = 0) {
  const complex = value !== null && typeof value === "object",
    node = document.createElement(complex ? "details" : "div");
  node.className = complex ? "" : "json-leaf";
  const label = complex ? document.createElement("summary") : node;
  const k = document.createElement("span");
  k.className = "key";
  highlight(k, key);
  label.append(k, document.createTextNode(": "));
  if (complex) {
    label.append(
      document.createTextNode(
        (Array.isArray(value) ? "Array" : "Object") +
          " · " +
          Object.keys(value).length,
      ),
    );
    node.append(label);
    node.open = depth < 2 || !!$("search").value;
    for (const [k, v] of Object.entries(value)) {
      if (
        $("search").value &&
        !JSON.stringify([k, v])
          .toLowerCase()
          .includes($("search").value.toLowerCase())
      )
        continue;
      node.append(tree(v, k, depth + 1));
    }
  } else {
    const v = document.createElement("span");
    v.className = value === null ? "null" : typeof value;
    highlight(v, JSON.stringify(value));
    label.append(v);
  }
  return node;
}
function renderData() {
  const mode = $("jsonMode").value;
  $("jsonTree").hidden = mode !== "tree";
  $("jsonPretty").hidden = mode !== "pretty";
  $("response").hidden = mode !== "raw";
  const data = events.length === 1 ? events[0] : events;
  $("jsonTree").replaceChildren(
    tree(data, events.length === 1 ? "response" : "events"),
  );
  $("jsonPretty").replaceChildren();
  highlight($("jsonPretty"), JSON.stringify(data, null, 2));
  $("response").replaceChildren();
  highlight($("response"), rawResponse);
  const q = $("search").value.toLowerCase(),
    hay = (mode === "raw" ? rawResponse : JSON.stringify(data)).toLowerCase();
  $("matches").textContent = q
    ? hay.split(q).length - 1 + " matches"
    : events.length + " events";
  $("toolPanel").hidden = !toolEvents.length;
  if (toolEvents.length)
    $("toolTree").replaceChildren(tree(toolEvents, "tool_calls"));
}
function schedule() {
  if (renderTimer) return;
  renderTimer = setTimeout(() => {
    renderTimer = null;
    renderMarkdown();
    if (!controller) renderData();
  }, 80);
}
function extract(o) {
  events.push(o);
  const msg = o.message ?? o.choices?.[0]?.delta ?? o.choices?.[0]?.message;
  answer += msg?.content ?? o.response ?? o.choices?.[0]?.text ?? "";
  const t = msg?.thinking ?? msg?.reasoning_content ?? o.thinking ?? "";
  reasoning += t;
  $("thoughts").hidden = !reasoning;
  if (msg?.tool_calls) toolEvents.push(...msg.tool_calls);
  schedule();
}
$("search").oninput = renderData;
$("jsonMode").onchange = renderData;
$("expand").onclick = () => {
  for (const d of $("jsonTree").querySelectorAll("details")) d.open = true;
};
$("collapse").onclick = () => {
  for (const d of $("jsonTree").querySelectorAll("details")) d.open = false;
};
$("copyResponse").onclick = () => navigator.clipboard.writeText(rawResponse);
$("send").onclick = async () => {
  try {
    JSON.parse($("body").value);
  } catch (e) {
    $("status").textContent = e.message;
    return;
  }
  answer = "";
  reasoning = "";
  events = [];
  toolEvents = [];
  rawResponse = "";
  renderData();
  controller = new AbortController();
  $("send").disabled = true;
  $("stop").disabled = false;
  for (const id of ["text", "thinking", "response"]) $(id).textContent = "";
  $("thoughts").hidden = true;
  const sent = JSON.parse($("body").value);
  $("status").textContent =
    "Running · stream: " +
    String(sent.stream ?? true) +
    " · think: " +
    String(sent.think ?? "model default");
  const start = performance.now();
  let pending = "",
    all = "";
  try {
    const res = await fetch($("endpoint").value, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: $("body").value,
      signal: controller.signal,
    });
    const streaming = /ndjson|event-stream/.test(
      res.headers.get("content-type") || "",
    );
    const reader = res.body.getReader(),
      decoder = new TextDecoder();
    function line(s) {
      s = s.trim();
      if (s.startsWith("data:")) s = s.slice(5).trim();
      if (!s || s === "[DONE]") return;
      try {
        extract(JSON.parse(s));
      } catch {}
    }
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      all += chunk;
      rawResponse = all;
      $("response").textContent = all;
      if (streaming) {
        pending += chunk;
        let i;
        while ((i = pending.indexOf("\n")) >= 0) {
          line(pending.slice(0, i));
          pending = pending.slice(i + 1);
        }
      }
    }
    if (streaming) line(pending);
    else {
      try {
        extract(JSON.parse(all));
      } catch {}
    }
    $("status").textContent =
      `HTTP ${res.status} · ${((performance.now() - start) / 1000).toFixed(1)} s · ${events.length} JSON event(s) · ${events.at(-1)?.done_reason ?? events.at(-1)?.choices?.[0]?.finish_reason ?? "complete"}`;
  } catch (e) {
    $("status").textContent = e.name === "AbortError" ? "Stopped" : e.message;
  } finally {
    $("send").disabled = false;
    $("stop").disabled = true;
    controller = null;
    renderMarkdown();
    renderData();
    if (!answer.trim())
      $("text").textContent = reasoning
        ? "Only thinking was returned. Disable Thinking or increase Max tokens."
        : "No text answer. Inspect JSON response for tool calls, data or errors.";
  }
};
$("stop").onclick = () => controller?.abort();
models();

$("prompt").oninput = () =>
  patchRequest((b) => {
    b[$("endpoint").value === "/api/embed" ? "input" : "prompt"] =
      $("prompt").value;
  });
