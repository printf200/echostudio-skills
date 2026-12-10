#!/usr/bin/env node
/**
 * EchoStudio Douyin Hot Open Skill CLI v1.2.0 (Zero external dependencies, Node 18+)
 * Aligned with EchoStudio Platform v26.1.86 & douyin-hot v2.2.6.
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
const DEFAULT_SKILL = "echostudio-douyin-hot";
const TERMINAL_TUTORIAL_STATUSES = new Set(["completed", "failed", "refunded"]);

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
    const next = {
        ...existing,
        apiKey,
        updatedAt: new Date().toISOString(),
        ...meta,
    };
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

function exitResult(res) {
    console.log(JSON.stringify(res.json, null, 2));
    process.exit(res.ok ? 0 : 1);
}

async function waitForTutorialCompletion(tutorialId, initialPayload, { channel, ref, timeoutSec = 120 }) {
    const deadline = Date.now() + Math.max(10, timeoutSec) * 1000;
    let latestResponse = initialPayload;
    while (Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 3000));
        const polled = await apiRequest(
            "GET",
            `/api/open/v1/douyin-hot/tutorials/${encodeURIComponent(tutorialId)}`,
            { channel, ref },
        );
        if (!polled.ok) continue;
        latestResponse = polled.json;
        const inner = polled.json?.data ?? polled.json;
        const detail = inner?.result ?? inner;
        const status = String(detail?.status ?? "").toLowerCase();
        if (TERMINAL_TUTORIAL_STATUSES.has(status)) {
            return { timedOut: false, status, response: latestResponse };
        }
    }
    const inner = latestResponse?.data ?? latestResponse;
    const detail = inner?.result ?? inner;
    return {
        timedOut: true,
        status: String(detail?.status ?? "pending"),
        response: latestResponse,
    };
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
        console.log(
            JSON.stringify(
                {
                    ok: false,
                    message: "请点击链接前往 EchoStudio 官网登录并获取 API Key",
                    connectUrl: fallbackUrl,
                },
                null,
                2,
            ),
        );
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
                instruction:
                    "请在打开的 EchoStudio 网页中登录并点击「一键授权回传」（首次连接即赠尝鲜积分）。",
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

    console.log(
        JSON.stringify(
            {
                ok: false,
                status: "timeout",
                connectUrl,
                message: "等待授权超时，可在网页完成登录后手动复制 API Key 并执行 set-key 保存。",
            },
            null,
            2,
        ),
    );
    process.exit(1);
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

    if (cmd === "playbooks") {
        exitResult(await apiRequest("GET", "/api/open/v1/douyin-hot/playbooks", { channel, ref }));
    }

    if (cmd === "music") {
        const qs = new URLSearchParams();
        if (flags["board-type"]) qs.set("boardType", flags["board-type"]);
        if (flags["playbook-key"]) qs.set("playbookKey", flags["playbook-key"]);
        if (flags.keyword) qs.set("keyword", flags.keyword);
        if (flags.limit) qs.set("limit", flags.limit);
        const queryStr = qs.toString();
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/douyin-hot/music${queryStr ? `?${queryStr}` : ""}`,
                { channel, ref },
            ),
        );
    }

    if (cmd === "trends") {
        const qs = new URLSearchParams();
        if (flags.keyword) qs.set("keyword", flags.keyword);
        if (flags.category) qs.set("category", flags.category);
        if (flags["play-style"]) qs.set("playStyle", flags["play-style"]);
        if (flags["shootable-only"] === "true") qs.set("shootableOnly", "true");
        if (flags.limit) qs.set("limit", flags.limit);
        const queryStr = qs.toString();
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/douyin-hot/trends${queryStr ? `?${queryStr}` : ""}`,
                { channel, ref },
            ),
        );
    }

    if (cmd === "play-categories") {
        exitResult(
            await apiRequest("GET", "/api/open/v1/douyin-hot/play-categories", { channel, ref }),
        );
    }

    if (cmd === "search") {
        const qs = new URLSearchParams();
        if (flags.keyword || positional[0]) qs.set("keyword", flags.keyword || positional[0]);
        if (flags["play-style"]) qs.set("playStyle", flags["play-style"]);
        if (flags["shootable-only"] === "true") qs.set("shootableOnly", "true");
        if (flags["sort-by"]) qs.set("sortBy", flags["sort-by"]);
        const queryStr = qs.toString();
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/douyin-hot/search${queryStr ? `?${queryStr}` : ""}`,
                { channel, ref },
            ),
        );
    }

    if (cmd === "parse-link") {
        const rawInput = flags.url || flags["raw-input"] || flags.text || positional[0];
        if (!rawInput) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --url <抖音链接或分享口令>",
                }),
            );
            process.exit(1);
        }
        exitResult(
            await apiRequest("POST", "/api/open/v1/douyin-hot/parse-link", {
                body: { rawInput },
                channel,
                ref,
            }),
        );
    }

    if (cmd === "angles") {
        const body = compactObject({
            topicId: flags["topic-id"],
            title: flags.title || positional[0],
            playbookKey: flags["playbook-key"],
            appearanceMode: flags["appearance-mode"],
            creatorIdentity: flags["creator-identity"],
            stylePreference: flags.style,
        });
        exitResult(
            await apiRequest("POST", "/api/open/v1/douyin-hot/angles", {
                body,
                channel,
                ref,
            }),
        );
    }

    if (cmd === "tutorial") {
        const topicId = flags["topic-id"];
        const customKeyword = flags.keyword;
        const sourceVideoUrl = flags["video-url"];
        if (!topicId && !customKeyword && !sourceVideoUrl && !positional[0]) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请至少提供 --topic-id <热点ID>、--keyword <玩法关键词> 或 --video-url <抖音链接>",
                }),
            );
            process.exit(1);
        }
        const body = compactObject({
            topicId,
            musicId: flags["music-id"],
            customKeyword: customKeyword || (!topicId && !sourceVideoUrl ? positional[0] : undefined),
            sourceVideoUrl,
            sourceMode: flags["source-mode"],
            playbookKey: flags["playbook-key"],
            playStyle: flags["play-style"],
            shootMode: flags["shoot-mode"],
            appearanceMode: flags["appearance-mode"],
            personaIndustry: flags.industry || flags["persona-industry"],
            personaGoal: flags.goal || flags["persona-goal"],
            durationSec: flags["duration-sec"] ? Number(flags["duration-sec"]) : undefined,
            scene: flags.scene,
            stylePreference: flags.style,
            selectedAngleTitle: flags["angle-title"],
            selectedAngleIdea: flags["angle-idea"],
            selectedAngleHook: flags["angle-hook"],
            force: flags.force === "true" ? true : undefined,
            preview: flags.preview === "true" ? true : undefined,
        });
        const created = await apiRequest("POST", "/api/open/v1/douyin-hot/tutorial", {
            body,
            channel,
            ref,
        });
        if (!created.ok) {
            exitResult(created);
        }

        const inner = created.json?.data ?? created.json;
        const createdTutorial = inner?.result ?? inner;
        const tutorialId = createdTutorial?.id;
        const initialStatus = String(createdTutorial?.status ?? "").toLowerCase();
        const noWait = flags["no-wait"] === "true";

        if (!noWait && tutorialId && !TERMINAL_TUTORIAL_STATUSES.has(initialStatus)) {
            const timeoutSec = flags["wait-timeout"] ? Number(flags["wait-timeout"]) : 120;
            const waited = await waitForTutorialCompletion(tutorialId, created.json, {
                channel,
                ref,
                timeoutSec,
            });
            const finalJson = waited.response;
            if (finalJson && typeof finalJson === "object") {
                const target = finalJson.data ?? finalJson;
                target._meta = {
                    ...(target._meta ?? {}),
                    ...(inner?._meta ?? {}),
                    pollingTimedOut: waited.timedOut,
                    finalStatus: waited.status,
                };
            }
            console.log(JSON.stringify(finalJson, null, 2));
            process.exit(waited.status === "failed" ? 1 : 0);
        }

        exitResult(created);
    }

    if (cmd === "tutorials") {
        const qs = new URLSearchParams();
        if (flags.page) qs.set("page", flags.page);
        if (flags["page-size"]) qs.set("pageSize", flags["page-size"]);
        if (flags["only-favorite"] === "true") qs.set("onlyFavorite", "true");
        if (flags["playbook-key"]) qs.set("playbookKey", flags["playbook-key"]);
        const queryStr = qs.toString();
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/douyin-hot/tutorials${queryStr ? `?${queryStr}` : ""}`,
                { channel, ref },
            ),
        );
    }

    if (cmd === "tutorial-detail") {
        const id = flags.id || flags["tutorial-id"] || positional[0];
        if (!id) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --id <教程ID>" }));
            process.exit(1);
        }
        exitResult(
            await apiRequest("GET", `/api/open/v1/douyin-hot/tutorials/${encodeURIComponent(id)}`, {
                channel,
                ref,
            }),
        );
    }

    if (cmd === "unlock-tutorial") {
        const id = flags.id || flags["tutorial-id"] || positional[0];
        if (!id) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --id <教程ID>" }));
            process.exit(1);
        }
        const unlocked = await apiRequest(
            "POST",
            `/api/open/v1/douyin-hot/tutorials/${encodeURIComponent(id)}/unlock`,
            { body: {}, channel, ref },
        );
        if (!unlocked.ok) {
            exitResult(unlocked);
        }
        const inner = unlocked.json?.data ?? unlocked.json;
        const resPayload = inner?.result ?? inner;
        const status = String(resPayload?.status ?? "").toLowerCase();
        const noWait = flags["no-wait"] === "true";
        if (!noWait && !TERMINAL_TUTORIAL_STATUSES.has(status)) {
            const timeoutSec = flags["wait-timeout"] ? Number(flags["wait-timeout"]) : 120;
            const waited = await waitForTutorialCompletion(id, unlocked.json, {
                channel,
                ref,
                timeoutSec,
            });
            console.log(JSON.stringify(waited.response, null, 2));
            process.exit(waited.status === "failed" ? 1 : 0);
        }
        exitResult(unlocked);
    }

    if (cmd === "refine-tutorial") {
        const id = flags.id || flags["tutorial-id"] || positional[0];
        const instruction = flags.instruction || flags.prompt || positional[1];
        if (!id || !instruction) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --id <教程ID> 和 --instruction <微调要求>",
                }),
            );
            process.exit(1);
        }
        exitResult(
            await apiRequest(
                "POST",
                `/api/open/v1/douyin-hot/tutorials/${encodeURIComponent(id)}/refine`,
                {
                    body: { instruction },
                    channel,
                    ref,
                    timeoutMs: 180_000,
                },
            ),
        );
    }

    if (cmd === "export-tutorial") {
        const id = flags.id || flags["tutorial-id"] || positional[0];
        if (!id) {
            console.error(JSON.stringify({ ok: false, message: "请提供 --id <教程ID>" }));
            process.exit(1);
        }
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/douyin-hot/tutorials/${encodeURIComponent(id)}/export`,
                { channel, ref },
            ),
        );
    }

    if (cmd === "weekly-plan") {
        const industry = flags.industry;
        const goal = flags.goal;
        if (!industry || !goal) {
            console.error(
                JSON.stringify({
                    ok: false,
                    message: "请提供 --industry <所属行业/赛道> 和 --goal <账号目标>",
                }),
            );
            process.exit(1);
        }
        const body = compactObject({
            industry,
            goal,
            seedKeyword: flags["seed-keyword"],
            stylePreference: flags.style,
        });
        exitResult(
            await apiRequest("POST", "/api/open/v1/douyin-hot/weekly-plan", {
                body,
                channel,
                ref,
                timeoutMs: 180_000,
            }),
        );
    }

    if (cmd === "weekly-plans") {
        exitResult(
            await apiRequest("GET", "/api/open/v1/douyin-hot/weekly-plans", { channel, ref }),
        );
    }

    if (cmd === "oauth-status") {
        exitResult(
            await apiRequest("GET", "/api/open/v1/douyin-hot/oauth/status", { channel, ref }),
        );
    }

    if (cmd === "oauth-videos") {
        const qs = new URLSearchParams();
        if (flags.cursor) qs.set("cursor", flags.cursor);
        if (flags.count) qs.set("count", flags.count);
        const queryStr = qs.toString();
        exitResult(
            await apiRequest(
                "GET",
                `/api/open/v1/douyin-hot/oauth/videos${queryStr ? `?${queryStr}` : ""}`,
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
                    "playbooks",
                    "music",
                    "trends",
                    "play-categories",
                    "search",
                    "parse-link",
                    "angles",
                    "tutorial",
                    "tutorials",
                    "tutorial-detail",
                    "unlock-tutorial",
                    "refine-tutorial",
                    "export-tutorial",
                    "weekly-plan",
                    "weekly-plans",
                    "oauth-status",
                    "oauth-videos",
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
