/**
 * Works only with "npm run dev". The + button on a screen (components/ScreenPages.jsx) calls /__add-page, and this file:
 *   1. takes the ready blank file of that screen (extraPages/readyPages.json), or makes a new file if it is already used
 *   2. saves the page name and address in extraPages/addedPages.json, so the page stays there
 */
import fs from "fs";
import path from "path";

const NAME_RULE = /^[A-Za-z][A-Za-z0-9 -]{1,39}$/;
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** "Marks report" -> "marks-report" (used in the address). */
const toSlug = (title) => title.toLowerCase().split(/[\s-]+/).filter(Boolean).join("-");
/** "Marks report" -> "MarksReport" (used in the file name). */
const toFileWord = (title) => title.split(/[\s-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("");

/** Code of a new blank page. */
function blankPage({ name, screen, address, title, file }) {
  const ids = [...screen.matchAll(/:(\w+)/g)].map((m) => m[1]);
  return `/**
 * Added page of: ${screen}
 * Address: ${address}
 * Header and sidebar come from the layout. Write your own code inside <Card>.
 */
import React from "react";
${ids.length ? `import { useParams } from "react-router-dom";\n` : ""}import { SimplePage, Card } from "../../../components/SimplePage.jsx";

export default function ${name}() {
${ids.length ? `  const { ${ids.join(", ")} } = useParams(); // from the address\n\n` : ""}  return (
    <SimplePage title="${title}">
      <Card>
        <p className="text-sm text-gray-500 dark:text-gray-400">This page is empty. Write your code in src/screens/extra/${file}</p>
${ids.map((x) => `        <p className="text-xs text-gray-400">${x}: {${x}}</p>\n`).join("")}      </Card>
    </SimplePage>
  );
}
`;
}

/** Adds one page. Returns the saved entry. Throws an Error with a message for the user. */
export function addPage(src, { role, page, title }) {
  const readJson = (name) => JSON.parse(fs.readFileSync(path.join(src, "extraPages", name), "utf8"));
  const ready = readJson("readyPages.json").find((p) => p.role === role && p.page === page);
  if (!ready) throw new Error("A page cannot be added to this screen.");

  title = String(title || "").trim();
  if (!NAME_RULE.test(title)) throw new Error("Use 2 to 40 letters, numbers or spaces. Start with a letter.");

  const added = readJson("addedPages.json");
  const slug = toSlug(title);
  if (added.some((p) => p.role === role && p.page === page && p.slug === slug)) {
    throw new Error("This screen already has a page with this name.");
  }

  const folder = path.join(src, "screens", "extra");
  const screen = `/${role}${page ? `/${page}` : ""}`;
  const address = `${screen}/pages/${slug}`;
  let file = ready.file;
  const readyPath = path.join(folder, file);

  if (fs.existsSync(readyPath) && !added.some((p) => p.file === file)) {
    // First page of this screen: use the ready file. Only its title and notes change.
    const code = fs.readFileSync(readyPath, "utf8")
      .replace(/title="[^"]* – New Page"/, () => `title="${title}"`)
      .replace(/^ \* Blank page for: /m, " * Added page of: ")
      .replace(/^ \* Not used yet\..*$/m, () => ` * Address: ${address}`)
      .replace("Write your code here.", () => `Write your code in src/screens/extra/${file}`);
    fs.writeFileSync(readyPath, code);
  } else {
    // Next pages: make a new file. A number is added if the file name is already taken.
    const base = ready.file.replace(/ExtraScreen\.jsx$/, "") + toFileWord(title);
    let name = `${base}Screen`;
    for (let n = 2; fs.existsSync(path.join(folder, `${name}.jsx`)); n += 1) name = `${base}${n}Screen`;
    file = `${name}.jsx`;
    fs.writeFileSync(path.join(folder, file), blankPage({ name: path.basename(name), screen, address, title, file }), { flag: "wx" });
  }

  const entry = { role, page, slug, title, file };
  fs.writeFileSync(path.join(src, "extraPages", "addedPages.json"), `${JSON.stringify([...added, entry], null, 2)}\n`);
  return entry;
}

/** Answers POST requests of one address, only on this computer and only from the app itself. */
export function localPost(server, url, run) {
  server.middlewares.use(url, (req, res) => {
    const send = (status, body) => {
      res.statusCode = status;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(body));
    };
    const host = req.headers.host || "";
    if (req.method !== "POST" || !LOCAL_HOST.test(host) || req.headers.origin !== `http://${host}`) {
      send(403, { message: "Not allowed." });
      return;
    }
    let text = "";
    req.on("data", (part) => {
      text += part;
      if (text.length > 5000) req.destroy();
    });
    req.on("end", async () => {
      try {
        send(200, await run(JSON.parse(text)));
      } catch (err) {
        send(400, { message: err.message });
      }
    });
  });
}

/** Vite plugin: the address /__add-page. */
export default function addPagePlugin() {
  return {
    name: "add-page",
    apply: "serve",
    configureServer(server) {
      localPost(server, "/__add-page", (body) => addPage(path.join(server.config.root, "src"), body));
    },
  };
}
