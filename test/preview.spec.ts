/**
 * @file Tests for preview HTML generation and temporary preview files.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
/* eslint-disable @typescript-eslint/consistent-type-assertions -- Child process doubles are narrowed to fit the spawn mock. */
/* eslint-disable max-lines-per-function -- Preview scenarios group related checks. */
/* eslint-disable max-nested-callbacks -- Describe and it callbacks nest by design. */
/* eslint-disable stylistic/max-len -- HTML expectations read better unwrapped. */
/* eslint-disable vitest/valid-expect -- Test expectations do not need messages. */
import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import { existsSync } from "node:fs";
import { readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { previewSprite, toPreviewHtml } from "../src/preview.js";
import {
  launchPreviewFile,
  selectPreviewCommand,
} from "../src/previewCommand.js";
import { spriteFromColourRows } from "../src/sprite.js";

vi.mock(import("node:child_process"), () => {
  return {
    spawn: vi.fn(),
  };
});

const mockedSpawn = vi.mocked(spawn);
const previewDirectoryPrefix = "pixel-art-preview-";

const sampleSprite = (): ReturnType<typeof spriteFromColourRows> => {
  return spriteFromColourRows([
    [ "#ff0000", null ],
    [ "#0000ff", "#00ff0080" ],
  ]);
};

const queueSpawnSuccess = (): ReturnType<typeof vi.fn> => {
  const unref = vi.fn();
  mockedSpawn.mockImplementation(() => {
    const child = Object.assign(new EventEmitter(), { unref });
    queueMicrotask(() => {
      child.emit("spawn");
    });
    return child as never;
  });
  return unref;
};

const queueSpawnFailure = (error: Error): void => {
  mockedSpawn.mockImplementation(() => {
    const child = new EventEmitter();
    queueMicrotask(() => {
      child.emit("error", error);
    });
    return child as never;
  });
};

describe("toPreviewHtml", () => {
  it("renders a self-contained HTML document with sensible defaults", async() => {
    expect.hasAssertions();
    const html = await toPreviewHtml(sampleSprite());
    expect(html).toContain("<!doctype html>");
    expect(html).toContain("<title>Pixel art preview</title>");
    expect(html).toContain("alt=\"Pixel art preview\"");
    expect(html).toContain("height=\"2\"");
    expect(html).toContain("width=\"2\"");
    expect(html).toContain("2 × 2 pixels");
    expect(html).toContain("src=\"data:image/png;base64,");
  });

  it("applies title escaping, scaling and backgrounds", async() => {
    expect.hasAssertions();
    const html = await toPreviewHtml(sampleSprite(), {
      background: "#ffffff",
      scale:      2,
      title:      "My <sprite> & \"friends\" 'here'",
    });
    expect(html).toContain(
      "<title>My &lt;sprite&gt; &amp; &quot;friends&quot; &#39;here&#39;</title>",
    );
    expect(html).toContain("height=\"4\"");
    expect(html).toContain("width=\"4\"");
    expect(html).toContain("4 × 4 pixels");
    expect(html).toContain("src=\"data:image/png;base64,");
  });
});

describe("previewSprite", () => {
  // eslint-disable-next-line vitest/require-hook -- Shared cleanup state is refreshed by the hook.
  let existingDirectories: Set<string> = new Set<string>();

  beforeEach(async() => {
    existingDirectories = new Set(await readdir(tmpdir()));
    mockedSpawn.mockReset();
  });

  afterEach(async() => {
    const entries = await readdir(tmpdir());
    const created = entries.filter((entry) => {
      return entry.startsWith(previewDirectoryPrefix)
        && !existingDirectories.has(entry);
    });
    await Promise.all(created.map(async(entry) => {
      await rm(join(tmpdir(), entry), { force: true, recursive: true });
    }));
  });

  it("writes a temporary HTML file without opening a browser", async() => {
    expect.hasAssertions();
    const result = await previewSprite(sampleSprite(), {
      open:  false,
      scale: 2,
      title: "Quiet preview",
    });
    expect(result.opened).toBeFalsy();
    expect(result.width).toBe(4);
    expect(result.height).toBe(4);
    expect(existsSync(result.filePath)).toBeTruthy();
    const html = await readFile(result.filePath, "utf8");
    expect(html).toContain("<title>Quiet preview</title>");
    expect(html).toContain("4 × 4 pixels");
    expect(mockedSpawn).not.toHaveBeenCalled();
    await result.cleanup();
    expect(existsSync(result.filePath)).toBeFalsy();
  });

  it("opens the preview file in the default browser", async() => {
    expect.hasAssertions();
    queueSpawnSuccess();
    const result = await previewSprite(sampleSprite());
    expect(result.opened).toBeTruthy();
    expect(mockedSpawn).toHaveBeenCalledTimes(1);
    const command = selectPreviewCommand(process.platform, result.filePath);
    expect(mockedSpawn).toHaveBeenCalledWith(command.command, command.args, {
      detached: true,
      stdio:    "ignore",
    });
    await result.cleanup();
  });

  it("rejects with the file path when the browser cannot open", async() => {
    expect.hasAssertions();
    queueSpawnFailure(new Error("ENOENT"));
    await expect(previewSprite(sampleSprite())).rejects.toThrow(
      "Could not open the preview in a browser.",
    );
    expect(mockedSpawn).toHaveBeenCalledTimes(1);
  });
});

describe("preview commands", () => {
  afterEach(() => {
    mockedSpawn.mockReset();
  });

  it("selects the right command for each platform", () => {
    expect.hasAssertions();
    expect(selectPreviewCommand("darwin", "/tmp/a.html")).toStrictEqual({
      args:    [ "/tmp/a.html" ],
      command: "open",
    });
    expect(selectPreviewCommand("win32", "/tmp/a.html")).toStrictEqual({
      args:    [ "/c", "start", "", "/tmp/a.html" ],
      command: "cmd",
    });
    expect(selectPreviewCommand("linux", "/tmp/a.html")).toStrictEqual({
      args:    [ "/tmp/a.html" ],
      command: "xdg-open",
    });
  });

  it("starts the preview command and detaches it", async() => {
    expect.hasAssertions();
    const unref = queueSpawnSuccess();
    await launchPreviewFile("/tmp/a.html", "darwin");
    expect(mockedSpawn).toHaveBeenCalledWith(
      "open",
      [ "/tmp/a.html" ],
      {
        detached: true,
        stdio:    "ignore",
      },
    );
    expect(unref).toHaveBeenCalledTimes(1);
  });

  it("rejects when the preview command fails", async() => {
    expect.hasAssertions();
    queueSpawnFailure(new Error("ENOENT"));
    await expect(launchPreviewFile("/tmp/a.html", "darwin")).rejects.toThrow(
      "ENOENT",
    );
  });
});
