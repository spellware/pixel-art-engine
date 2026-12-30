/**
 * @file Shared types for the playground examples.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */

interface PlaygroundExample {
  code:        string;
  description: string;
  id:          string;
  name:        string;
  run:         () => HTMLElement | Promise<HTMLElement>;
}

interface ExampleGroup {
  description: string;
  examples:    Array<PlaygroundExample>;
  id:          string;
  name:        string;
}

interface PreviewSnapshot {
  filePath: string;
  height:   number;
  html:     string;
  opened:   boolean;
  width:    number;
}

export type { ExampleGroup, PlaygroundExample, PreviewSnapshot };
