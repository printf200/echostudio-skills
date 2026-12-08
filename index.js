/**
 * DeepSeek Harness (dsh) bundle entry: registers every packaged
 * `skills/<name>/SKILL.md` bundle in this repository on `ctx.skills`, so the
 * skills ship with the profile cleanly without copying files or extra deps.
 * @module echostudio-skills
 */

import { readdirSync, readFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Same rank as packaged dsh skill providers (`BUNDLED_SKILL_RANK` in `@deepseek-ai/dsh-skill`). */
const BUNDLED_SKILL_RANK = 600;
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PROVIDER_NAME = "echostudio";
const SKILLS_ROOT = fileURLToPath(new URL("./skills/", import.meta.url));

export const name = "echostudio-skills";
export const inject = ["skills"];

/**
 * Register the packaged EchoStudio skill directory as one `ctx.skills` provider.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  if (loadSkillsSync().length === 0) {
    throw new Error(`echostudio: no SKILL.md bundles found under ${SKILLS_ROOT}`);
  }

  ctx.skills.registerProvider(() => ({
    name: PROVIDER_NAME,
    async list(options) {
      options?.signal?.throwIfAborted();
      const listed = await loadSkills(options?.signal);
      options?.signal?.throwIfAborted();
      return listed.map(toCandidate);
    },
    async get(candidate, options) {
      options?.signal?.throwIfAborted();
      const listed = await loadSkills(options?.signal);
      options?.signal?.throwIfAborted();
      const skill = listed.find((entry) => entry.name === candidate.name);
      return skill === undefined ? undefined : toDefinition(skill);
    },
  }));
}

async function loadSkills(signal) {
  const entries = await readdir(SKILLS_ROOT, { withFileTypes: true });
  const skills = [];
  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    signal?.throwIfAborted();
    const directory = join(SKILLS_ROOT, entry.name);
    const skillFile = join(directory, "SKILL.md");
    const raw = await readFile(skillFile, { encoding: "utf8", signal });
    skills.push(parseSkill(raw, directory, skillFile));
  }
  return sortSkills(skills);
}

function loadSkillsSync() {
  const entries = readdirSync(SKILLS_ROOT, { withFileTypes: true });
  const skills = [];
  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    const directory = join(SKILLS_ROOT, entry.name);
    const skillFile = join(directory, "SKILL.md");
    skills.push(parseSkill(readFileSync(skillFile, "utf8"), directory, skillFile));
  }
  return sortSkills(skills);
}

function parseSkill(raw, directory, skillFile) {
  const parsed = parseFrontmatter(raw);
  if (parsed === undefined) {
    throw new Error(`echostudio: ${skillFile} is missing YAML frontmatter`);
  }
  const skillName = stringField(parsed.data, "name");
  const description = stringField(parsed.data, "description");
  if (skillName === undefined || description === undefined) {
    throw new Error(`echostudio: ${skillFile} frontmatter requires name and description`);
  }
  if (!SKILL_NAME.test(skillName)) {
    throw new Error(`echostudio: invalid skill name "${skillName}"`);
  }
  return {
    name: skillName,
    description,
    invocation: {
      modelInvocable: parsed.data["disable-model-invocation"] !== true,
      userInvocable: parsed.data["user-invocable"] !== false,
    },
    provider: PROVIDER_NAME,
    source: "bundled",
    resourceBase: { kind: "directory", path: directory },
    rank: BUNDLED_SKILL_RANK,
    locator: skillFile,
    path: skillFile,
    content: parsed.body.trim(),
  };
}

function sortSkills(skills) {
  const names = new Set();
  for (const skill of skills) {
    if (names.has(skill.name)) {
      throw new Error(`echostudio: duplicate skill name "${skill.name}"`);
    }
    names.add(skill.name);
  }
  return [...skills].sort((left, right) => left.name.localeCompare(right.name));
}

function toCandidate(skill) {
  return {
    name: skill.name,
    description: skill.description,
    invocation: skill.invocation,
    provider: skill.provider,
    source: skill.source,
    resourceBase: skill.resourceBase,
    rank: skill.rank,
    locator: skill.locator,
    path: skill.path,
  };
}

function toDefinition(skill) {
  return {
    name: skill.name,
    description: skill.description,
    invocation: skill.invocation,
    provider: skill.provider,
    source: skill.source,
    resourceBase: skill.resourceBase,
    path: skill.path,
    content: skill.content,
  };
}

/**
 * Split a leading `---` fenced YAML block from the Markdown body using Node stdlib only.
 * Supports single/double quoted strings, boolean literals, and YAML block scalars (`>`, `>-`, `|`, `|-`).
 * @param {string} raw
 * @returns {{ data: Record<string, unknown>, body: string } | undefined}
 */
function parseFrontmatter(raw) {
  const firstLineEnd = raw.indexOf("\n");
  if (firstLineEnd < 0) return undefined;
  if (raw.slice(0, firstLineEnd).replace(/\r$/, "") !== "---") return undefined;
  const start = firstLineEnd + 1;
  const closing = findClosingFrontmatter(raw, start);
  if (closing === undefined) return undefined;
  const data = parseSimpleYaml(raw.slice(start, closing.start));
  return { data, body: raw.slice(closing.bodyStart) };
}

function findClosingFrontmatter(raw, start) {
  let lineStart = start;
  while (lineStart <= raw.length) {
    const nextNewline = raw.indexOf("\n", lineStart);
    const lineEnd = nextNewline < 0 ? raw.length : nextNewline;
    if (raw.slice(lineStart, lineEnd).replace(/\r$/, "") === "---") {
      return { start: lineStart, bodyStart: nextNewline < 0 ? raw.length : nextNewline + 1 };
    }
    if (nextNewline < 0) return undefined;
    lineStart = nextNewline + 1;
  }
  return undefined;
}

function parseSimpleYaml(block) {
  const data = {};
  const lines = block.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!match) continue;
    const [, key, rawVal] = match;
    const trimmed = rawVal.trim();
    if (trimmed === ">" || trimmed === ">-" || trimmed === "|" || trimmed === "|-") {
      const folded = trimmed.startsWith(">");
      const blockLines = [];
      let indent = null;
      while (i + 1 < lines.length) {
        const next = lines[i + 1];
        if (!next.trim()) {
          blockLines.push("");
          i += 1;
          continue;
        }
        const mIndent = /^(\s+)/.exec(next);
        if (!mIndent) break;
        if (indent === null) indent = mIndent[1].length;
        blockLines.push(next.slice(Math.min(indent, mIndent[1].length)));
        i += 1;
      }
      data[key] = (folded ? blockLines.join(" ").replace(/\s+/g, " ") : blockLines.join("\n")).trim();
      continue;
    }
    data[key] = parseScalar(trimmed);
  }
  return data;
}

function parseScalar(val) {
  if (val === "true") return true;
  if (val === "false") return false;
  if (val.length >= 2 && val.startsWith('"') && val.endsWith('"')) {
    return val
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t");
  }
  if (val.length >= 2 && val.startsWith("'") && val.endsWith("'")) {
    return val.slice(1, -1).replace(/''/g, "'");
  }
  return val;
}

function stringField(data, key) {
  const value = data[key];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
