const key = "worldeater.fastest.v1",
  prefix = "worldeater.best.";
let session = [],
  unsaved = false;
function top(rows) {
  return rows
    .filter(
      (r) =>
        r &&
        typeof r.seed === "string" &&
        Number.isSafeInteger(r.ms) &&
        r.ms > 0,
    )
    .sort((a, b) => a.ms - b.ms)
    .slice(0, 10);
}
export function readRuns() {
  if (unsaved) return session;
  let rows = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(saved)) rows = top(saved);
  } catch {}
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(prefix)) continue;
      const seed = k.slice(prefix.length),
        ms = Number(localStorage.getItem(k));
      if (!rows.some((r) => r.seed === seed && r.ms === ms))
        rows.push({ seed, ms });
    }
  } catch {}
  return top(rows);
}
export function finish(seed, time) {
  const current = { seed, ms: Math.round(time) };
  // Read the previous seed record before the game replaces it.
  session = top([current, ...readRuns()]);
  try {
    localStorage.setItem(key, JSON.stringify(session));
    unsaved = false;
  } catch {
    unsaved = true;
  }
  return { rows: session, rank: session.indexOf(current) + 1 };
}
export function components(React, format, Splits) {
  const h = React.createElement;
  function Board({ rows, rank }) {
    return h(
      "div",
      { className: "records" },
      rows.length
        ? h(
            "ol",
            { "aria-label": "Your fastest finishes" },
            rows.map(({ ms, seed }, i) =>
              h(
                "li",
                { key: i, className: rank === i + 1 ? "latest" : "" },
                h("b", null, "#" + (i + 1)),
                h("span", { title: seed }, seed),
                rank === i + 1 ? h("small", null, "This run") : null,
                h("strong", null, format(ms)),
              ),
            ),
          )
        : h("p", null, "Devour the World Core to record your first time."),
      h(
        "footer",
        null,
        unsaved
          ? "Storage unavailable · This session only"
          : "Top 10 across all seeds · This browser",
      ),
    );
  }
  function Results({ result, splits }) {
    const [show, set] = React.useState(false);
    return h(
      "section",
      { className: "run-results" },
      h(
        "div",
        { className: "switcher" },
        ["Your best times", "Region splits"].map((text, i) =>
          h(
            "button",
            {
              key: text,
              "aria-pressed": show === !!i,
              onClick: () => set(!!i),
            },
            text,
          ),
        ),
      ),
      show ? h(Splits, { splits }) : h(Board, result),
    );
  }
  function Menu() {
    const [rows, set] = React.useState(null);
    return h(
      React.Fragment,
      null,
      h(
        "button",
        { className: "times-link", onClick: () => set(readRuns()) },
        "Your best times",
      ),
      rows &&
        h(
          "div",
          {
            className: "overlay",
            role: "dialog",
            "aria-label": "Your best times",
            onKeyDown: (e) => {
              if (e.key === "Escape") set(null);
            },
          },
          h(
            "div",
            { className: "panel times-panel" },
            h("h2", null, "Your best times"),
            h(Board, { rows }),
            h(
              "button",
              {
                className: "btn btn-primary",
                autoFocus: true,
                onClick: () => set(null),
              },
              "Back to menu",
            ),
          ),
        ),
    );
  }
  return { Results, Menu };
}
