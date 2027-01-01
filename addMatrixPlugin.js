/**
 * Works only with "npm run dev". The + button on a matrix (components/MatrixTools.jsx) calls /__matrix, and this file
 * writes the new column or row into the code of that screen. It uses the "MATRIX <id>" comments inside each table.
 */
import fs from "fs";
import path from "path";
import { transformWithEsbuild } from "vite";
import { localPost } from "./addPagePlugin.js";

const NAME_RULE = /^[A-Za-z][A-Za-z0-9 -]{1,39}$/;

const GREEN_HEAD = "px-4 py-3 text-center text-xs font-black uppercase tracking-wider";
const TASK_CELL = "px-4 py-3.5 text-center text-sm font-extrabold text-gray-900 dark:text-white";
const TASK_FIRST = "px-4 py-3.5 text-center text-sm font-extrabold text-[#15803d] dark:text-[#34d399]";
const taskMatrix = { file: "screens/teacher/TeacherAssessmentScreen.jsx", loop: "cloCodes", item: "code", example: "r.taskName", head: GREEN_HEAD, cell: TASK_CELL, first: TASK_FIRST };
const syncMatrix = {
  file: "screens/teacher/TeacherSynchronizationScreen.jsx", loop: "teachers", item: "teacher", example: "row.topicName",
  head: "px-3 py-2 text-center text-xs font-black uppercase text-gray-500 dark:text-gray-400",
  cell: "px-3 py-3 text-center text-sm text-gray-900 dark:text-gray-100",
  first: "sticky left-0 z-10 bg-white px-3 py-3 text-left text-sm font-bold text-gray-900 dark:bg-[#0c181a] dark:text-gray-100 sm:px-4",
};
const approvalMatrix = { file: "screens/hod/HodCloApprovalsScreen.jsx", head: "px-2 py-2", cell: "px-2 py-2 text-center", first: "px-2 py-2 font-bold" };

/**
 * Every matrix of the system.
 *   file: where its code is        loop/item: the list that makes its columns        more: other columns after that list
 *   example: something the new cell can show        head/cell/first: styles of a heading, a cell and the first cell of a row
 */
const MATRICES = {
  "peo-plo": {
    file: "screens/hod/HodPeoPloMappingScreen.jsx", loop: "sortedPeos", item: "peo", example: "plo.ploCode",
    head: "min-w-[72px] px-2 py-3 text-center text-xs font-semibold text-gray-700 dark:text-gray-300",
    cell: "px-1 py-2 text-center align-middle text-gray-900 dark:text-white",
    first: "sticky left-0 z-10 border-r border-gray-200 bg-white px-3 py-3 font-semibold text-gray-900 dark:border-white/10 dark:bg-[#0c181a] dark:text-white",
  },
  "plo-course": {
    file: "screens/hod/HodPloCourseMappingScreen.jsx", loop: "sortedPlos", item: "plo", example: "course.courseCode",
    head: "min-w-[72px] px-2 py-3 text-center text-xs font-semibold text-gray-700 dark:text-gray-300",
    cell: "px-1 py-2 text-center align-middle text-gray-900 dark:text-white",
    first: "sticky left-0 z-10 border-r border-gray-200 bg-white px-3 py-3 font-semibold text-gray-900 dark:border-white/10 dark:bg-[#0c181a] dark:text-white",
  },
  "clo-plo": {
    file: "screens/teacher/TeacherCloPloMappingScreen.jsx", loop: "plos", item: "plo", example: "clo.cloCode",
    head: "min-w-[4.75rem] px-2 py-3.5 text-center text-xs font-black uppercase tracking-wider sm:px-4",
    cell: "min-w-[4.75rem] px-2 py-2.5 text-center text-sm font-extrabold text-gray-900 dark:text-white",
    first: "sticky left-0 z-10 bg-white px-3 py-3.5 text-center text-sm font-extrabold text-[#15803d] dark:bg-[#0c181a] dark:text-[#34d399]",
  },
  "clo-plo-report": {
    file: "components/MappingInsightsPanel.jsx", loop: "plos", item: "p", example: "r.cloCode",
    head: "min-w-[5.5rem] bg-[#15803d] px-2 py-3 text-center text-xs font-black uppercase tracking-wider text-white",
    cell: "px-2 py-2.5 text-center text-sm font-extrabold text-gray-900 dark:text-white",
    first: "sticky left-0 z-10 bg-white px-3 py-2.5 text-center text-sm font-extrabold text-[#15803d] dark:bg-[#0c181a] dark:text-[#34d399]",
  },
  "task-clo": taskMatrix,
  "completed-local": taskMatrix,
  "completed-totals": taskMatrix,
  "remaining-local": taskMatrix,
  "remaining-totals": taskMatrix,
  "topic-clo": {
    file: "components/TopicCloMappingTab.jsx", loop: "clos", item: "c", example: "r.topicTitle",
    head: "w-20 px-2 py-2 text-center text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-gray-400",
    cell: "px-2 py-2.5 text-center text-sm text-gray-900 dark:text-white",
    first: "px-4 py-2.5 text-sm font-bold text-gray-900 dark:text-white",
  },
  "student-plo": {
    file: "components/PloMatrixView.jsx", more: 2, example: "plo.ploCode",
    head: "border-b border-l border-gray-200 px-4 py-3 text-center text-xs font-black uppercase tracking-wide text-gray-600 dark:border-[#1b2c2e] dark:text-gray-300",
    cell: "border-b border-l border-gray-100 px-4 py-3.5 text-center text-gray-900 dark:border-[#1b2c2e] dark:text-white",
    first: "border-b border-gray-100 px-4 py-3.5 text-sm font-black text-gray-900 dark:border-[#1b2c2e] dark:text-white",
  },
  "course-plo": {
    file: "components/PloMatrixView.jsx", loop: "studentPlos", item: "plo", example: "course.courseCode",
    head: "border-b border-l border-gray-200 px-3 py-3 text-center text-xs font-black text-emerald-800 dark:border-[#1b2c2e] dark:text-emerald-300",
    cell: "border-b border-l border-gray-100 px-3 py-3 text-center text-gray-900 dark:border-[#1b2c2e] dark:text-white",
    first: "sticky left-0 z-10 border-b border-gray-100 bg-white px-4 py-3 text-sm font-black text-gray-900 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-white",
  },
  "sync-matrix": syncMatrix,
  "sync-common": { ...syncMatrix, loop: "activeTeachers" },
  "sync-gaps": syncMatrix,
  "marks-sheet": {
    file: "screens/teacher/TeacherAssessmentMarksScreen.jsx", loop: "questions", item: "q", more: 2, example: "student.aridNo",
    head: "w-20 min-w-[5rem] px-2 py-3 text-center align-middle font-black",
    cell: "px-2 py-2 text-center align-middle text-gray-900 dark:text-white",
    first: "sticky left-0 z-10 bg-white px-3 py-2 text-left font-extrabold text-gray-900 dark:bg-[#0c181a] dark:text-white sm:px-4",
  },
  "component-marks": {
    file: "screens/teacher/TeacherComponentMarksScreen.jsx", loop: "columns", item: "col", more: 1, example: "s.fullName",
    head: "px-3 py-3", cell: "px-3 py-2 text-gray-900", first: "px-3 py-2 font-medium text-gray-900",
  },
  "award-list": {
    file: "screens/teacher/TeacherCourseResultsScreen.jsx", more: 11, headRows: 3, example: "row.fullName",
    head: "border border-black px-2 py-1", cell: "border border-black px-2 py-1 font-bold", first: "border border-black px-2 py-1 font-bold",
  },
  "type-clo": {
    file: "screens/teacher/TeacherCloResultsScreen.jsx", loop: "clos", item: "c", example: "row.assessmentTypeName",
    head: "px-2 py-2", cell: "px-2 py-2 text-center font-bold", first: "px-2 py-2 font-extrabold",
  },
  "clo-trend": {
    file: "screens/quality/CloTrendView.jsx", loop: "sessions", item: "s", more: 1, example: "row.cloCode",
    head: "px-3 py-2 text-center", cell: "px-3 py-2 text-center text-gray-900", first: "px-3 py-2 font-semibold text-gray-900",
  },
  "approval-topic-clo": {
    file: "screens/hod/HodCloApprovalsScreen.jsx", loop: "columns", item: "c", example: "r.displayTitle",
    head: "px-2 py-1.5 text-center font-semibold text-gray-500", cell: "px-2 py-1.5 text-center text-gray-900", first: "px-3 py-1.5 font-semibold text-gray-900",
  },
  "approval-clo-plo": { ...approvalMatrix, loop: "plos", item: "p", example: 'pick(row, "cloCode", "CloCode")' },
  "approval-clo-task": { ...approvalMatrix, loop: "types", item: "t", example: 'pick(row, "cloCode", "CloCode")' },
};

const comment = (kind, title, id, part, end) => `{/* NEW ${kind.toUpperCase()} "${title}" [${id}] ${part} - ${end} */}`;

/** One heading or cell of a new column. "part" is heading, empty heading, cell or total cell. */
function columnCode(id, title, part) {
  const m = MATRICES[id];
  const heading = part.endsWith("heading");
  const tag = heading ? "th" : "td";
  const lines = [comment("column", title, id, part, "start")];
  if (part === "empty heading") lines.push("<th />");
  else {
    lines.push(`<${tag}${heading && m.headRows ? ` rowSpan={${m.headRows}}` : ""} className="${heading ? m.head : m.cell}">`);
    if (part === "cell") lines.push(`  {/* Write your code here, for example {${m.example}} */}`);
    lines.push(`  ${heading ? title : "–"}`, `</${tag}>`);
  }
  return [...lines, comment("column", title, id, part, "end")];
}

/** A new row: first cell with its name, one cell for every column, and the columns already added with +. */
function rowCode(id, title, addedColumns) {
  const m = MATRICES[id];
  const cells = [];
  if (m.loop) cells.push(`{${m.loop}.map((${m.item}, i) => (`, `  <td key={i} className="${m.cell}">–</td>`, "))}");
  for (let i = 0; i < (m.more || 0); i += 1) cells.push(`<td className="${m.cell}">–</td>`);
  addedColumns.forEach((column) => cells.push(...columnCode(id, column, "total cell")));
  return [
    comment("row", title, id, "row", "start"),
    '<tr className="border-t border-gray-100 dark:border-[#1b2c2e]">',
    `  <td className="${m.first}">${title}</td>`,
    "  {/* Cells of this row. Write your code in place of the – */}",
    ...cells.map((line) => `  ${line}`),
    `  {/* MATRIX ${id}: new total cell goes above this line */}`,
    "</tr>",
    comment("row", title, id, "row", "end"),
  ];
}

/** Everything added to a matrix, with its line numbers now. */
function listAdded(code, id) {
  const added = [];
  code.split(/\r?\n/).forEach((text, i) => {
    const found = text.match(/\{\/\* NEW (COLUMN|ROW) "([^"]+)" \[([^\]]+)\] (.+) - start \*\/\}/);
    if (!found || found[3] !== id || found[4] === "empty heading") return;
    const kind = found[1].toLowerCase();
    let item = added.find((a) => a.kind === kind && a.title === found[2]);
    if (!item) added.push((item = { kind, title: found[2], places: [] }));
    item.places.push({ part: found[4], line: i + 1 });
  });
  return added;
}

/** Writes the new pieces above the "MATRIX" comments of this matrix. */
function insert(code, id, kind, title) {
  const columns = listAdded(code, id).filter((a) => a.kind === "column").map((a) => a.title);
  const eol = code.includes("\r\n") ? "\r\n" : "\n";
  let count = 0;
  const next = code.replace(/^([ \t]*)\{\/\* MATRIX (\S+): new (.+) goes above this line \*\/\}/gm, (line, space, matrix, part) => {
    if (matrix !== id || (part === "row") !== (kind === "row")) return line;
    count += 1;
    const piece = kind === "row" ? rowCode(id, title, columns) : columnCode(id, title, part);
    return piece.map((text) => space + text + eol).join("") + line;
  });
  if (!count) throw new Error(`The "MATRIX ${id}" comments are missing in src/${MATRICES[id].file}.`);
  return next;
}

/** Deletes all pieces of one added column or row. */
function remove(code, id, kind, title) {
  const name = `NEW ${kind.toUpperCase()} "${title}" [${id}] `;
  const piece = new RegExp(`^[ \\t]*\\{/\\* ${name.replace(/[[\]]/g, "\\$&")}(.+?) - start \\*/\\}[\\s\\S]*?\\{/\\* ${name.replace(/[[\]]/g, "\\$&")}\\1 - end \\*/\\}[ \\t]*\\r?\\n`, "gm");
  const pieces = code.match(piece) || [];
  const total = code.split(name).length - 1;
  // Each piece must have exactly its own start and end comment, so no other code can be deleted.
  if (!pieces.length || total !== pieces.length * 2 || pieces.some((p) => p.split(name).length !== 3)) {
    throw new Error(`Its start or end comment was changed. Delete it by hand in src/${MATRICES[id].file}.`);
  }
  return code.replace(piece, "");
}

/** Runs one request: action is list, add or remove. */
export async function changeMatrix(src, { action, matrix, kind, title }) {
  if (!Object.hasOwn(MATRICES, String(matrix))) throw new Error("Unknown matrix.");
  const { file } = MATRICES[matrix];
  const full = path.join(src, file);
  let code = fs.readFileSync(full, "utf8");

  if (action !== "list") {
    if (kind !== "column" && kind !== "row") throw new Error("Choose column or row.");
    title = String(title || "").trim();
    if (!NAME_RULE.test(title)) throw new Error("Use 2 to 40 letters, numbers, spaces or hyphens. Start with a letter.");
    const exists = listAdded(code, matrix).some((a) => a.kind === kind && a.title.toLowerCase() === title.toLowerCase());
    if (action === "add" && exists) throw new Error(`This matrix already has a ${kind} with this name.`);

    const check = (text, message) => transformWithEsbuild(text, full, { loader: "jsx" }).catch(() => { throw new Error(message); });
    await check(code, `src/${file} has a code error. Fix it first.`);
    const next = action === "add" ? insert(code, matrix, kind, title) : remove(code, matrix, kind, title);
    await check(next, "This change would break the code, so nothing was changed.");
    fs.writeFileSync(full, next);
    code = next;
  }
  return { file: `src/${file}`, added: listAdded(code, matrix) };
}

/** Vite plugin: the address /__matrix, only on this computer and only from the app itself. */
export default function addMatrixPlugin() {
  return {
    name: "add-matrix",
    apply: "serve",
    configureServer(server) {
      localPost(server, "/__matrix", (body) => changeMatrix(path.join(server.config.root, "src"), body));
    },
  };
}
