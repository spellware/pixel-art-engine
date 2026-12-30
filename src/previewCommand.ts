/**
 * @file Platform-specific commands for opening a preview file in a browser.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { spawn } from "node:child_process";

type PreviewPlatform = typeof process.platform;

interface PreviewCommand {
  args:    Array<string>;
  command: string;
}

/**
 * Picks the command that opens a file with the default application.
 * @param platform - The Node.js platform identifier.
 * @param filePath - The file to open.
 * @returns The command name and its arguments.
 */
const selectPreviewCommand = (
  platform: PreviewPlatform,
  filePath: string,
): PreviewCommand => {
  if (platform === "darwin") {
    return {
      args:    [ filePath ],
      command: "open",
    };
  }
  if (platform === "win32") {
    return {
      args:    [ "/c", "start", "", filePath ],
      command: "cmd",
    };
  }
  return {
    args:    [ filePath ],
    command: "xdg-open",
  };
};

/**
 * Starts the command that opens a preview file, without waiting for it to exit.
 * @param filePath - The file to open.
 * @param platform - The platform identifier. Defaults to the current platform.
 * @returns A promise that resolves once the browser command has started.
 * @throws {Error} When the browser command could not be started.
 */
const launchPreviewFile = async(
  filePath: string,
  platform: PreviewPlatform = process.platform,
): Promise<void> => {
  const { args, command } = selectPreviewCommand(platform, filePath);
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      detached: true,
      stdio:    "ignore",
    });
    child.once("error", (error: Error) => {
      reject(error);
    });
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  });
};

export { launchPreviewFile, selectPreviewCommand };
export type { PreviewCommand, PreviewPlatform };
