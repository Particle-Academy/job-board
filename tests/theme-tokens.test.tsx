// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { act, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { JobDetail } from "../src/components/JobDetail";
import type { JobPosting } from "../src/types";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * Every colour here follows the kit's theme: a host that sets a `--fancy-*`
 * token restyles this package with it, and a host that sets nothing sees the
 * colours it always saw. So no source file may paint a fixed colour.
 *
 * The rules are the ones the alignment dashboard's Design card counts
 * (`.ai/tools/alignment-dashboard/collect.mjs`, `scanColours`): Tailwind palette
 * colour classes, hex colours, and literal `color="<hue>"` props. A
 * `var(--fancy-x, fallback)` is a token, because its fallback is overridable.
 */
const PALETTE =
    "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const CLASS_RE = new RegExp(
    `(?<![\\w-])(?:[a-z-]+:)*(?:bg|text|border(?:-[trblxy])?|ring(?:-offset)?|outline|divide|from|via|to|fill|stroke|shadow|accent|caret|decoration|placeholder)-(?:${PALETTE})-(?:50|[1-9]00|950)(?:\\/\\d{1,3})?(?![\\w-])`,
    "g",
);
const HEX_RE = /(?<![\w&#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w])/g;
const COLOR_PROP_RE = /\bcolor=["']([a-z]+)["']/g;

function literalsIn(source: string): string[] {
    const text = source
        .replace(/\/\*[\s\S]*?\*\//g, " ")
        .replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1")
        .replace(/var\(\s*(--fancy-[a-z0-9-]+)\s*,[^)]*\)/g, "var($1)");
    const props = [...text.matchAll(COLOR_PROP_RE)]
        .filter((m) => PALETTE.split("|").includes(m[1] as string))
        .map((m) => m[0]);
    return [...(text.match(CLASS_RE) ?? []), ...(text.match(HEX_RE) ?? []), ...props];
}

function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return /\.(tsx?|css)$/.test(path) && !/\.(test|spec)\.tsx?$/.test(path) ? [path] : [];
    });
}

function mount(el: ReactElement) {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    act(() => root.render(el));
    return { host, unmount: () => act(() => root.unmount()) };
}

describe("theme tokens", () => {
    it("the scan sees a class, a hex and a hue prop, and passes a token", () => {
        expect(literalsIn(`<Badge color="zinc" className="bg-zinc-50" style={{ color: "#fff" }} />`)).toEqual([
            "bg-zinc-50",
            "#fff",
            'color="zinc"',
        ]);
        expect(literalsIn(`bg-[color:var(--fancy-p-neutral-50,var(--color-zinc-50))] color="muted"`)).toEqual([]);
    });

    it("no source file paints a fixed colour", () => {
        const root = join(__dirname, "..");
        const files = sourceFiles(join(root, "src"));
        expect(files.length).toBeGreaterThan(0);
        const found = files.flatMap((file) =>
            literalsIn(readFileSync(file, "utf8")).map((hit) => `${relative(root, file).replaceAll("\\", "/")}: ${hit}`),
        );
        expect(found).toEqual([]);
    });

    it("the contact callout is neutral, token-backed, and paints none of Callout's default blue", () => {
        const posting = {
            id: 1,
            title: "Security Officer",
            accepts_applications: true,
            contact_email: "jobs@example.com",
        } as unknown as JobPosting;
        const { host, unmount } = mount(<JobDetail posting={posting} />);
        const callout = host.querySelector("[data-react-fancy-callout]");
        expect(callout).not.toBeNull();
        const cls = callout?.className ?? "";
        expect(cls).not.toMatch(/blue/);
        // The exact colours Callout's `zinc` painted remain the fallbacks.
        expect(cls).toContain("border-[color:var(--fancy-border-strong,var(--color-zinc-500))]");
        expect(cls).toContain("bg-[color:var(--fancy-p-neutral-50,var(--color-zinc-50))]");
        expect(cls).toContain("text-[color:var(--fancy-text,var(--color-zinc-900))]");
        expect(cls).toContain("dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]");
        unmount();
    });
});
