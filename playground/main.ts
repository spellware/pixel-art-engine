/**
 * @file Entry point for the interactive pixel art engine playground.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import { exampleGroups } from "./examples/index.js";
import { createElement } from "./ui.js";
import type { ExampleGroup, PlaygroundExample } from "./types.js";

/**
 * Builds the sidebar navigation with links to every example.
 * @param groups - The example groups to link to.
 * @returns The navigation element.
 */
const buildNavigation = (groups: ReadonlyArray<ExampleGroup>): HTMLElement => {
  const sidebar = createElement("aside", { className: "sidebar" });
  sidebar.append(
    createElement("p", {
      className: "sidebar-title",
      text:      "Methods",
    }),
  );
  const nav = createElement("nav");
  for (const group of groups) {
    const section = createElement("div", { className: "nav-group" });
    section.append(
      createElement("p", {
        className: "nav-group-title",
        text:      group.name,
      }),
    );
    const list = createElement("ul", { className: "nav-list" });
    for (const example of group.examples) {
      const item = createElement("li");
      const link = createElement("a", {
        className: "nav-link",
        text:      example.name,
      });
      link.href = `#example-${example.id}`;
      item.append(link);
      list.append(item);
    }
    section.append(list);
    nav.append(section);
  }
  sidebar.append(nav);
  return sidebar;
};

/**
 * Creates the code panel for an example.
 * @param code - The example source code.
 * @returns The code panel element.
 */
const buildCodePanel = (code: string): HTMLElement => {
  const panel = createElement("div", { className: "panel code-panel" });
  panel.append(
    createElement("span", { className: "panel-label", text: "Code" }),
  );
  const pre = createElement("pre");
  pre.append(createElement("code", { text: code }));
  panel.append(pre);
  return panel;
};

/**
 * Creates the output panel that will hold an example result.
 * @param id - The example identifier, used for accessibility.
 * @returns The output panel element.
 */
const buildOutputPanel = (id: string): HTMLElement => {
  const panel = createElement("div", { className: "panel output-panel" });
  panel.id = `output-${id}`;
  panel.append(
    createElement("span", { className: "panel-label", text: "Output" }),
  );
  return panel;
};

/**
 * Runs an example and places its output, or its error, in the output panel.
 * @param example - The example to run.
 * @param panel - The output panel to fill.
 */
const runExample = async(
  example: PlaygroundExample,
  panel: HTMLElement,
): Promise<void> => {
  try {
    const output = await example.run();
    panel.append(output);
  } catch(error) {
    const message = error instanceof Error
      ? error.message
      : "The example failed.";
    panel.append(
      createElement("pre", { className: "output-error", text: message }),
    );
  }
};

/**
 * Builds one example card with code on the left and output on the right.
 * @param example - The example to display.
 * @returns The card element.
 */
const buildExampleCard = (example: PlaygroundExample): HTMLElement => {
  const card = createElement("article", { className: "example-card" });
  card.id = `example-${example.id}`;
  const header = createElement("header", { className: "example-header" });
  header.append(
    createElement("h3", { className: "example-name", text: example.name }),
    createElement("p", {
      className: "example-description",
      text:      example.description,
    }),
  );
  const body = createElement("div", { className: "example-body" });
  body.append(buildCodePanel(example.code), buildOutputPanel(example.id));
  card.append(header, body);
  return card;
};

/**
 * Builds a heading for an example group.
 * @param group - The group to introduce.
 * @returns The heading element.
 */
const buildGroupHeading = (group: ExampleGroup): HTMLElement => {
  const heading = createElement("div", { className: "group-heading" });
  heading.append(
    createElement("h2", { text: group.name }),
    createElement("span", { text: group.description }),
  );
  return heading;
};

/**
 * Builds the hero header for the playground.
 * @returns The hero element.
 */
const buildHero = (): HTMLElement => {
  const hero = createElement("header", { className: "hero" });
  const titleRow = createElement("div", { className: "hero-title" });
  titleRow.append(
    createElement("h1", { text: "Pixel Art Engine" }),
    createElement("span", {
      className: "version-badge",
      text:      `v${__PACKAGE_VERSION__}`,
    }),
  );
  hero.append(
    createElement("p", { className: "eyebrow", text: "Documentation" }),
    titleRow,
    createElement("p", {
      className: "lead",
      text:      "Every exported method running live in your browser. "
        + "Code on the left, real output on the right.",
    }),
  );
  return hero;
};

/**
 * Builds a group heading and all of its example cards.
 * @param group - The group to display.
 * @param runs - A list collecting pending example runs.
 * @returns The section containing the heading and cards.
 */
const buildGroupSection = (
  group: ExampleGroup,
  runs: Array<Promise<void>>,
): HTMLElement => {
  const section = createElement("section");
  section.append(buildGroupHeading(group));
  const list = createElement("div", { className: "example-list" });
  for (const example of group.examples) {
    const card = buildExampleCard(example);
    const panel = card.querySelector<HTMLElement>(".output-panel");
    if (panel !== null) {
      runs.push(runExample(example, panel));
    }
    list.append(card);
  }
  section.append(list);
  return section;
};

/**
 * Builds the footer credit.
 * @returns The footer element.
 */
const buildFooter = (): HTMLElement => {
  const footer = createElement("footer", { className: "footer" });
  footer.append("Built with love by ");
  const link = createElement("a", { text: "SpellWare" });
  link.href = "https://spellware.dev";
  footer.append(link);
  return footer;
};

/**
 * Mounts the playground page.
 */
const mount = async(): Promise<void> => {
  const root = document.querySelector<HTMLElement>("#app");
  if (root === null) {
    throw new Error("The playground root element is missing.");
  }
  const runs: Array<Promise<void>> = [];
  const main = createElement("main");
  main.append(buildHero());
  for (const group of exampleGroups) {
    main.append(buildGroupSection(group, runs));
  }
  main.append(buildFooter());
  const shell = createElement("div", { className: "page-shell" });
  shell.append(buildNavigation(exampleGroups), main);
  root.append(shell);
  await Promise.all(runs);
};

export { mount };
