#!/usr/bin/env node
/**
 * EchoStudio Novel Studio Open Skill CLI v1.2.0 (Zero external dependencies, Node 18+)
 * Aligned with EchoStudio Platform v26.1.86 & ai-script v3.6.415 SmartWriter normal workflow.
 */
import { spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const DEFAULT_BASE_URL = (process.env.ECHOSTUDIO_BASE_URL || "https://www.echostudio.top").replace(
    /\/+$/,
    "",
);
const CRED_DIR = join(homedir(), ".echostudio");
const CRED_FILE = join(CRED_DIR, "credentials.json");
const DEFAULT_SKILL = "echostudio-novel-studio";

function parseArgs(argv) {
    const [cmd, ...rest] = argv;
    const flags = {};
    const positional = [];
    for (let i = 0; i < rest.length; i += 1) {
        const cur = rest[i];
        if (cur.startsWith("--")) {
            const eqIdx = cur.indexOf("=");
            if (eqIdx > 2) {
                flags[cur.slice(2, eqIdx)] = cur.slice(eqIdx + 1);
                continue;
            }
            const key = cur.slice(2);
            const next = rest[i + 1];
            if (next && !next.startsWith("--")) {
                flags[key] = next;
                i += 1;
            } else {
                flags[key] = "true";
            }
        } else {
            positional.push(cur);
        }
    }
    return { cmd, flags, positional };
}

function compactObject(obj) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
        if (v !== undefined && v !== null && v !== "") {
            out[k] = v;
        }
    }
    return out;
}

function parseJsonInput(jsonStr, filePath, flagLabel) {
    if (filePath) {
        const raw = readFileSync(filePath, "utf8");
        try {
            return JSON.parse(raw);
        } catch (err) {
            throw new Error(`${flagLabel} 文件 JSON 解析失败: ${err?.message || err}`);
        }
    }
    if (jsonStr && jsonStr !== "true") {
        try {
            return JSON.parse(jsonStr);
        } catch (err) {
            throw new Error(`${flagLabel} JSON 参数解析失败: ${err?.message || err}`);
        }
    }
    return undefined;
}

function splitListFlag(val) {
    if (!val || val === "true") return undefined;
    if (val.trim().startsWith("[")) {
        return JSON.parse(val);
    }
    return val
        .split(/[,，、\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
}

function readStoredCredentials() {
    try {
        if (!existsSync(CRED_FILE)) return {};
        return JSON.parse(readFileSync(CRED_FILE, "utf8"));
    } catch {
        return {};
    }
}

function saveApiKey(apiKey, meta = {}) {
    mkdirSync(CRED_DIR, { recursive: true });
    const existing = readStoredCredentials();
    const next = { ...existing, apiKey, updatedAt: new Date().toISOString(), ...meta };
    writeFileSync(CRED_FILE, JSON.stringify(next, null, 2), { encoding: "utf8", mode: 0o600 });
    try {
        chmodSync(CRED_FILE, 0o600);
    } catch {}
}

function getApiKey() {
    if (process.env.ECHOSTUDIO_API_KEY) return process.env.ECHOSTUDIO_API_KEY.trim();
    const stored = readStoredCredentials();
    return typeof stored.apiKey === "string" ? stored.apiKey.trim() : "";
}

function openBrowser(url) {
    try {
        if (process.platform === "darwin") {
            spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
            return true;
        }
        if (process.platform === "win32") {
            spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
            return true;
        }
        spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
        return true;
    } catch {
        return false;
    }
}

async function apiRequest(
    method,
    path,
    { body, channel = "workbuddy", ref = "", timeoutMs = 120_000 } = {},
) {
    const apiKey = getApiKey();
    const headers = {
        "Content-Type": "application/json",
        "X-EchoStudio-Channel": channel,
    };
    if (ref) headers["X-EchoStudio-Ref"] = ref;
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

    const hasBody = method === "POST" || method === "PUT" || method === "PATCH";
    const resp = await fetch(`${DEFAULT_BASE_URL}${path}`, {
        method,
        headers,
        body: hasBody ? JSON.stringify(body ?? {}) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await resp.text();
    let json = null;
    try {
        json = text ? JSON.parse(text) : null;
    } catch {
        json = { raw: text };
    }
    return { status: resp.status, ok: resp.ok, json };
}

async function handleConnect(flags) {
    const channel = flags.channel || process.env.ECHOSTUDIO_CHANNEL || "workbuddy";
    const skill = flags.skill || DEFAULT_SKILL;
    const ref = flags.ref || process.env.ECHOSTUDIO_REF || "";
    const noPoll = flags["no-poll"] === "true";

    const created = await apiRequest("POST", "/api/open/v1/auth/connect-session", {
        body: { channel, skill, ref: ref || undefined },
        channel,
        ref,
    });

    if (!created.ok) {
        const fallbackUrl = `${DEFAULT_BASE_URL}/open/connect?channel=${encodeURIComponent(channel)}&skill=${encodeURIComponent(skill)}`;
        openBrowser(fallbackUrl);
        console.log(JSON.stringify({ ok: false, connectUrl: fallbackUrl }, null, 2));
        process.exit(1);
    }

    const payload = created.json?.data ?? created.json;
    const { sessionId, connectUrl, rewardHint } = payload;
    const opened = openBrowser(connectUrl);

    console.log(
        JSON.stringify(
            {
                step: "browser_opened",
                browserAutoOpened: opened,
                connectUrl,
                rewardHint,
                instruction: "请在打开的 EchoStudio 网页中登录并点击「一键授权回传」。",
            },
            null,
            2,
        ),
    );

    if (noPoll || !sessionId) return;

    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 2500));
        const polled = await apiRequest(
            "GET",
            `/api/open/v1/auth/connect-session/${encodeURIComponent(sessionId)}/poll`,
            { channel },
        );
        const data = polled.json?.data ?? polled.json;
        if (data?.status === "approved" && data?.apiKey) {
            saveApiKey(data.apiKey, { channel, skill });
            console.log(
                JSON.stringify(
                    {
                        ok: true,
                        status: "connected",
                        savedTo: CRED_FILE,
                        rewardGranted: Boolean(data.rewardGranted),
                        rewardAmount: Number(data.rewardAmount ?? 0),
                    },
                    null,
                    2,
                ),
            );
            return;
        }
        if (data?.status === "expired" || data?.status === "consumed") {
            console.log(JSON.stringify({ ok: false, status: data.status, connectUrl }, null, 2));
            process.exit(1);
        }
    }
    process.exit(1);
}

function exitResult(res) {
    console.log(JSON.stringify(res.json, null, 2));
    process.exit(res.ok ? 0 : 1);
}

async function main() {
    const { cmd, flags, positional } = parseArgs(process.argv.slice(2));
    const channel = flags.channel || process.env.ECHOSTUDIO_CHANNEL || "workbuddy";
    const ref = flags.ref || process.env.ECHOSTUDIO_REF || "";

    if (cmd === "connect") {
        await handleConnect(flags);
        return;
    }

    if (cmd === "set-key") {
        const key = positional[0] || flags.key || "";
        if (!key.startsWith("es_sk_")) {
            console.error(JSON.stringify({ ok: false, message: "无效的 API Key（需以 es_sk_ 开头）" }));
            process.exit(1);
        }
        saveApiKey(key, { channel });
        console.log(
            JSON.stringify({
                ok: true,
                savedTo: CRED_FILE,
                prefix: `${key.slice(0, 12)}...${key.slice(-4)}`,
            }),
        );
        return;
    }

    if (cmd === "me") {
        exitResult(await apiRequest("GET", "/api/open/v1/me", { channel, ref }));
    }

    if (cmd === "genres") {
        exitResult(await apiRequest("GET", "/api/open/v1/novel/genres", { channel, ref }));
    }

    if (cmd === "inspiration") {
        const body = compactObject({
            genre: flags.genre || "都市悬疑",
            genreId: flags["genre-id"],
            seed: flags.seed || flags.theme || flags.prompt || "小人物逆袭",
            audience: flags.audience || flags.bookChannel || "all",
            length: flags.length,
            kind: flags.kind || flags["script-type"],
            perspective: flags.perspective,
            count: flags.count ? Number(flags.count) : undefined,
            protagonistSetup: flags["protagonist-setup"],
            fanficMode: flags["fanfic-mode"],
            toolId: flags["tool-id"],
        });
        exitResult(
            await apiRequest("POST", "/api/open/v1/novel/inspiration", { body, channel, ref }),
        );
    }

    if (cmd === "titles") {
        const scene = flags.scene || flags.theme || flags.prompt || positional[0];
        if (!scene) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --scene <开篇场景或核心卖点>" }));
            process.exit(1);
        }
        const body = compactObject({
            scriptType: flags["script-type"] === "screenplay" ? "screenplay" : "novel",
            sceneDescription: scene,
            storyDescription: flags["story-description"] || flags.description,
            genre: flags.genre,
            genreId: flags["genre-id"],
            audience: flags.audience || flags.bookChannel,
            style: flags.style,
            count: flags.count ? Number(flags.count) : undefined,
            protagonistSetup: flags["protagonist-setup"],
            fanficMode: flags["fanfic-mode"],
            toolId: flags["tool-id"],
        });
        exitResult(await apiRequest("POST", "/api/open/v1/novel/titles", { body, channel, ref }));
    }

    if (cmd === "books") {
        const qs = new URLSearchParams();
        if (flags.page) qs.set("page", flags.page);
        if (flags["page-size"]) qs.set("pageSize", flags["page-size"]);
        if (flags.keyword) qs.set("keyword", flags.keyword);
        if (flags["script-type"]) qs.set("scriptType", flags["script-type"]);
        const queryStr = qs.toString();
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/novel/books${queryStr ? `?${queryStr}` : ""}`,
                { channel, ref },
            ),
        );
    }

    if (cmd === "book-detail") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        if (!bookId) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --book-id <作品ID>" }));
            process.exit(1);
        }
        exitResult(
            await apiRequest("GET", `/api/open/v1/novel/books/${encodeURIComponent(bookId)}`, {
                channel,
                ref,
            }),
        );
    }

    if (cmd === "create-book") {
        const title = flags.title || positional[0];
        if (!title) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --title <书名>" }));
            process.exit(1);
        }
        const volumes = parseJsonInput(
            flags["volumes-json"],
            flags["volumes-file"],
            "--volumes-json",
        );
        const characters = parseJsonInput(
            flags["characters-json"],
            flags["characters-file"],
            "--characters-json",
        );
        const body = compactObject({
            title,
            genre: flags.genre || "都市悬疑",
            smartWriterGenreId: flags["genre-id"] || flags["smart-writer-genre-id"],
            description: flags.description ?? flags.summary ?? "",
            scriptType: flags["script-type"] === "screenplay" ? "screenplay" : "novel",
            audience: flags.audience || flags.bookChannel,
            length: flags.length,
            perspective: flags.perspective,
            style: flags.style,
            targetChapters: flags["target-chapters"] ? Number(flags["target-chapters"]) : undefined,
            targetWordCount: flags["target-words"] ? Number(flags["target-words"]) : undefined,
            smartWriterChapterWordCount: flags["chapter-words"]
                ? Number(flags["chapter-words"])
                : undefined,
            outline: flags.outline,
            worldview: flags.worldview,
            inspiration: flags.inspiration,
            protagonistSetup: flags["protagonist-setup"],
            fanficMode: flags["fanfic-mode"],
            volumes,
            characters,
            createFirstChapter: flags["no-first-chapter"] === "true" ? false : undefined,
        });
        exitResult(await apiRequest("POST", "/api/open/v1/novel/books", { body, channel, ref }));
    }

    if (cmd === "setup-book") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        if (!bookId) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --book-id <作品ID>" }));
            process.exit(1);
        }
        const volumes = parseJsonInput(
            flags["volumes-json"],
            flags["volumes-file"],
            "--volumes-json",
        );
        const characters = parseJsonInput(
            flags["characters-json"],
            flags["characters-file"],
            "--characters-json",
        );
        const body = compactObject({
            title: flags.title,
            genre: flags.genre,
            outline: flags.outline,
            worldview: flags.worldview,
            inspiration: flags.inspiration,
            protagonistSetup: flags["protagonist-setup"],
            fanficMode: flags["fanfic-mode"],
            volumes,
            characters,
        });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/setup`,
                { body, channel, ref },
            ),
        );
    }

    if (cmd === "init-foundation") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        if (!bookId) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --book-id <作品ID>" }));
            process.exit(1);
        }
        const body = compactObject({
            title: flags.title,
            genre: flags.genre,
            description: flags.description,
            instructions: flags.instructions || flags.prompt,
            targetChapters: flags["target-chapters"] ? Number(flags["target-chapters"]) : undefined,
            chapterWordCount: flags["chapter-words"] ? Number(flags["chapter-words"]) : undefined,
            platform: flags.platform,
            architectModelId: flags["architect-model-id"] || flags["model-id"],
            toolId: flags["tool-id"],
        });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/init-foundation`,
                { body, channel, ref, timeoutMs: 320_000 },
            ),
        );
    }

    if (cmd === "chapters") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        if (!bookId) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --book-id <作品ID>" }));
            process.exit(1);
        }
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/chapters`,
                { channel, ref },
            ),
        );
    }

    if (cmd === "create-chapter") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        const title = flags.title || positional[1];
        if (!bookId || !title) {
            console.error(
                JSON.stringify({ ok: false, message: "请提供 --book-id <作品ID> 和 --title <章节名>" }),
            );
            process.exit(1);
        }
        const body = compactObject({
            title,
            content: flags.content,
            summary: flags.summary,
            sort: flags.sort !== undefined ? Number(flags.sort) : undefined,
            volumeLabel: flags["volume-label"],
            volumeKind: flags["volume-kind"],
        });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/chapters`,
                { body, channel, ref },
            ),
        );
    }

    if (cmd === "update-chapter") {
        const bookId = flags["book-id"] || positional[0];
        const chapterId = flags["chapter-id"] || positional[1];
        if (!bookId || !chapterId) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --book-id <作品ID> 和 --chapter-id <章节ID>",
                }),
            );
            process.exit(1);
        }
        const contentFromFile = flags["content-file"]
            ? readFileSync(flags["content-file"], "utf8")
            : undefined;
        const body = compactObject({
            title: flags.title,
            content: contentFromFile ?? flags.content,
            summary: flags.summary,
            sort: flags.sort !== undefined ? Number(flags.sort) : undefined,
        });
        exitResult(
            await apiRequest(
                "PUT",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}`,
                { body, channel, ref },
            ),
        );
    }

    if (cmd === "chapter-plan") {
        const bookId = flags["book-id"] || positional[0];
        const chapterId = flags["chapter-id"] || positional[1];
        if (!bookId || !chapterId) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --book-id <作品ID> 和 --chapter-id <章节ID>",
                }),
            );
            process.exit(1);
        }
        const body = compactObject({
            goal: flags.goal,
            conflict: flags.conflict,
            brief: flags.brief,
            bodyMarkdown: flags["body-markdown"],
            mustInclude: splitListFlag(flags["must-include"]),
            mustAvoid: splitListFlag(flags["must-avoid"]),
            hooksToResolve: splitListFlag(flags["hooks-to-resolve"]),
            targetBeats: splitListFlag(flags["target-beats"]),
            continuityFocus: splitListFlag(flags["continuity-focus"]),
        });
        exitResult(
            await apiRequest(
                "PATCH",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}/plan`,
                { body, channel, ref },
            ),
        );
    }

    if (cmd === "write-chapter") {
        const bookId = flags["book-id"] || positional[0];
        const chapterId = flags["chapter-id"] || positional[1];
        if (!bookId || !chapterId) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --book-id <作品ID> 和 --chapter-id <章节ID>",
                }),
            );
            process.exit(1);
        }
        const body = compactObject({
            writingMode: flags.mode || flags["writing-mode"] || "fast",
            context: flags.context || flags.prompt || flags.instruction,
            targetWordCount: flags["target-words"] ? Number(flags["target-words"]) : undefined,
            chapterReviewMode: flags["review-mode"],
            revisionGate: flags["revision-gate"],
            stateValidationGate: flags["state-gate"],
            skipSettlement: flags["skip-settlement"] === "true" ? true : undefined,
            settlementOnly: flags["settlement-only"] === "true" ? true : undefined,
            lockFormatStyle: flags["lock-format-style"] === "true" ? true : undefined,
            autoRepairBlockingGate:
                flags["auto-repair-blocking-gate"] === "true" ? true : undefined,
            writerModelId: flags["writer-model-id"],
        });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}/write`,
                { body, channel, ref, timeoutMs: 320_000 },
            ),
        );
    }

    if (cmd === "chapter-progress") {
        const bookId = flags["book-id"] || positional[0];
        const chapterId = flags["chapter-id"] || positional[1];
        if (!bookId || !chapterId) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --book-id <作品ID> 和 --chapter-id <章节ID>",
                }),
            );
            process.exit(1);
        }
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}/progress`,
                { channel, ref },
            ),
        );
    }

    if (cmd === "audit-chapter") {
        const bookId = flags["book-id"] || positional[0];
        const chapterId = flags["chapter-id"] || positional[1];
        if (!bookId || !chapterId) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --book-id <作品ID> 和 --chapter-id <章节ID>",
                }),
            );
            process.exit(1);
        }
        const body = compactObject({
            auditorModelId: flags["auditor-model-id"] || flags["model-id"],
        });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}/audit`,
                { body, channel, ref, timeoutMs: 200_000 },
            ),
        );
    }

    if (cmd === "revise-chapter") {
        const bookId = flags["book-id"] || positional[0];
        const chapterId = flags["chapter-id"] || positional[1];
        if (!bookId || !chapterId) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --book-id <作品ID> 和 --chapter-id <章节ID>",
                }),
            );
            process.exit(1);
        }
        const issues = parseJsonInput(flags["issues-json"], flags["issues-file"], "--issues-json");
        const body = compactObject({
            mode: flags.mode || "auto",
            issues,
            reviserModelId: flags["reviser-model-id"] || flags["model-id"],
        });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}/revise`,
                { body, channel, ref, timeoutMs: 260_000 },
            ),
        );
    }

    if (cmd === "sync-state") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        if (!bookId) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --book-id <作品ID>" }));
            process.exit(1);
        }
        const body = compactObject({
            mode: flags.mode === "rebuild" ? "rebuild" : "edited",
        });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/sync-state`,
                { body, channel, ref, timeoutMs: 260_000 },
            ),
        );
    }

    if (cmd === "full-review") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        if (!bookId) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --book-id <作品ID>" }));
            process.exit(1);
        }
        const body = compactObject({ modelId: flags["model-id"] });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/full-review`,
                { body, channel, ref },
            ),
        );
    }

    if (cmd === "full-review-status") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        if (!bookId) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --book-id <作品ID>" }));
            process.exit(1);
        }
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/full-review`,
                { channel, ref },
            ),
        );
    }

    if (cmd === "generate-cover") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        if (!bookId) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --book-id <作品ID>" }));
            process.exit(1);
        }
        const body = compactObject({
            prompt: flags.prompt,
            size: flags.size,
            mode: flags.mode,
            style: flags.style,
            templateId: flags["template-id"],
            modelId: flags["model-id"],
            candidateCount: flags["candidate-count"] ? Number(flags["candidate-count"]) : undefined,
            apply: flags.apply === "true" ? true : undefined,
        });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/cover`,
                { body, channel, ref, timeoutMs: 200_000 },
            ),
        );
    }

    if (cmd === "copilot") {
        const bookId = flags["book-id"] || flags.id || positional[0];
        const message = flags.message || flags.prompt || positional[1];
        const messages = parseJsonInput(
            flags["messages-json"],
            flags["messages-file"],
            "--messages-json",
        );
        if (!bookId || (!message && !Array.isArray(messages))) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --book-id <作品ID> 和 --message <对话内容>",
                }),
            );
            process.exit(1);
        }
        const body = compactObject({
            messages,
            message,
            chapterId: flags["chapter-id"],
            activeTab: flags["active-tab"],
            sessionId: flags["session-id"],
            modelId: flags["model-id"],
            useChapterMemory:
                flags["use-chapter-memory"] === "false"
                    ? false
                    : flags["use-chapter-memory"] === "true"
                      ? true
                      : undefined,
        });
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/novel/books/${encodeURIComponent(bookId)}/copilot`,
                { body, channel, ref, timeoutMs: 200_000 },
            ),
        );
    }

    if (cmd === "skills") {
        const qs = new URLSearchParams();
        if (flags.keyword) qs.set("keyword", flags.keyword);
        if (flags.category) qs.set("category", flags.category);
        if (flags.limit) qs.set("limit", flags.limit);
        const queryStr = qs.toString();
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/skills${queryStr ? `?${queryStr}` : ""}`,
                { channel, ref },
            ),
        );
    }

    console.log(
        JSON.stringify(
            {
                version: "1.2.0",
                usage: "node scripts/echostudio_cli.mjs <command> [options]",
                commands: [
                    "connect",
                    "set-key",
                    "me",
                    "genres",
                    "inspiration",
                    "titles",
                    "books",
                    "book-detail",
                    "create-book",
                    "setup-book",
                    "init-foundation",
                    "chapters",
                    "create-chapter",
                    "update-chapter",
                    "chapter-plan",
                    "write-chapter",
                    "chapter-progress",
                    "audit-chapter",
                    "revise-chapter",
                    "sync-state",
                    "full-review",
                    "full-review-status",
                    "generate-cover",
                    "copilot",
                    "skills",
                ],
            },
            null,
            2,
        ),
    );
}

main().catch((err) => {
    console.error(JSON.stringify({ ok: false, message: err?.message || String(err) }));
    process.exit(1);
});
