import path from "node:path";

interface Images {
  readonly docs: ReadonlyMap<string, string>;
  readonly exists: (file: string) => boolean;
  readonly images: readonly string[];
  readonly made: readonly string[];
}

interface Reference {
  readonly doc: string;
  readonly file: string;
  readonly target: string;
}

const MARKDOWN_IMAGE = /!\[[^\]]*\]\((?<target>[^)\s]+)\)/gu;
const IMG_TAG = /<img\s[^>]*?src="(?<target>[^"]+)"/gu;
const EXTERNAL = /^[a-z]+:/u;
const REGENERATE = "run pnpm docs:screenshots";
const DECLARE = "add a screen for it to scripts/lib/docs-screens.ts";

function withoutAnchor(target: string): string {
  const [file = ""] = target.split("#");
  return file;
}

function referencesIn(doc: string, markdown: string): readonly Reference[] {
  const targets = [...markdown.matchAll(MARKDOWN_IMAGE), ...markdown.matchAll(IMG_TAG)].map(
    ([, target = ""]: readonly string[]) => target,
  );
  return targets
    .filter((target) => !EXTERNAL.test(target))
    .map((target) => ({ doc, file: path.join(path.dirname(doc), withoutAnchor(target)), target }));
}

function referenceFailure({ exists, made }: Images, { doc, file, target }: Reference): readonly string[] {
  if (!made.includes(file)) {
    return [`${doc}: image ${target} isn't one pnpm docs:screenshots makes; ${DECLARE}`];
  }
  if (!exists(file)) {
    return [`${doc}: image ${target} doesn't exist; ${REGENERATE}`];
  }
  return [];
}

function unreferenced(image: string, referenced: ReadonlySet<string>): readonly string[] {
  if (referenced.has(image)) {
    return [];
  }
  return [`${image}: no doc references it`];
}

function unmade(image: string, made: readonly string[]): readonly string[] {
  if (made.includes(image)) {
    return [];
  }
  return [`${image}: no screen makes it; ${DECLARE}`];
}

function imageFailures(checked: Images): readonly string[] {
  const references = [...checked.docs].flatMap(([doc, markdown]: readonly [string, string]) =>
    referencesIn(doc, markdown),
  );
  const referenced = new Set(references.map((reference) => reference.file));
  return [
    ...references.flatMap((reference) => referenceFailure(checked, reference)),
    ...checked.images.flatMap((image) => [...unreferenced(image, referenced), ...unmade(image, checked.made)]),
  ];
}

export { imageFailures };
