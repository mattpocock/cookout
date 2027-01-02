import { Array as Arr, Option, Predicate, Record as Rec, String as Str, pipe } from "effect";
import { withLocalTimes } from "./local-time.ts";
import { withoutServerText } from "./without-server-text.ts";

interface Column<Row> {
  readonly header: string;
  readonly cell: (row: Row) => string;
}

interface Table<Row> {
  readonly columns: readonly Column<Row>[];
  readonly empty: string;
  readonly rows: readonly Row[];
}

interface Counted {
  readonly count: number;
  readonly many: string;
  readonly one: string;
}

type Field = readonly [label: string, value: Option.Option<string>];

const GAP = "  ";
const SHOWN_CHARACTERS = 120;
const ONE = 1;

function widthOf<Row>(rows: readonly Row[], { cell, header }: Column<Row>): number {
  return Math.max(header.length, ...Arr.map(rows, (row) => cell(row).length));
}

function joined(cells: readonly string[], widths: readonly number[]): string {
  return Str.trimEnd(
    Arr.join(
      Arr.zipWith(cells, widths, (cell, width) => Str.padEnd(width)(cell)),
      GAP,
    ),
  );
}

function table<Row>({ columns, empty, rows }: Table<Row>): string {
  if (!Arr.isReadonlyArrayNonEmpty(rows)) {
    return empty;
  }
  const widths = Arr.map(columns, (column) => widthOf(rows, column));
  const header = joined(
    Arr.map(columns, ({ header: name }) => name),
    widths,
  );
  const lines = Arr.map(rows, (row) =>
    joined(
      Arr.map(columns, ({ cell }) => cell(row)),
      widths,
    ),
  );
  return Arr.join([header, ...lines], "\n");
}

function fields(each: readonly Field[]): string {
  const present = Arr.getSomes(
    Arr.map(each, ([label, value]) => Option.map(value, (text) => [`${label}:`, text] as const)),
  );
  const width = Math.max(...Arr.map(present, ([label]) => label.length));
  return Arr.join(
    Arr.map(present, ([label, text]) => `${Str.padEnd(width)(label)} ${text}`),
    "\n",
  );
}

function shown(text: string): Option.Option<string> {
  return Option.some(text);
}

function oneLine(text: string): string {
  return pipe(text, Str.replaceAll(/\s+/gu, " "), Str.trim, Str.takeLeft(SHOWN_CHARACTERS));
}

function counted({ count, many, one }: Counted): string {
  if (count === ONE) {
    return `1 ${one}`;
  }
  return `${String(count)} ${many}`;
}

function nested(value: unknown): string {
  if (Arr.isArray(value)) {
    return Arr.join(Arr.map(value, nested), ", ");
  }
  if (Predicate.isObject(value)) {
    const each = Arr.map(Rec.toEntries({ ...value }), ([key, inside]: readonly [string, unknown]) =>
      Arr.join([key, nested(inside)], " "),
    );
    return `(${Arr.join(each, ", ")})`;
  }
  return String(value);
}

function pairs(value: object): string {
  const kept = withLocalTimes(withoutServerText(value));
  return Str.slice(ONE, -ONE)(nested(kept));
}

export { timeText } from "./local-time.ts";

export { type Column, counted, fields, oneLine, pairs, shown, table };
