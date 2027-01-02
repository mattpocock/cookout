type SlotsIn<Pattern extends string> = Pattern extends `${string}{${infer Slot}}${infer Rest}`
  ? Exclude<Slot, ` ${string}`> | SlotsIn<Rest>
  : never;

type Given<Pattern extends string, Value> = [SlotsIn<Pattern>] extends [never]
  ? readonly []
  : readonly [values: Readonly<Record<SlotsIn<Pattern>, Value>>];

const SLOT = /\{(?<slot>\w+)\}/u;
const PAIR = 2;
const TEXT = 0;

interface Filling<Value> {
  readonly pattern: string;
  readonly values: Readonly<Record<string, Value>>;
}

function filledIn<Value>({ pattern, values }: Filling<Value>): readonly (Value | string)[] {
  return pattern.split(SLOT).map((piece, at) => {
    if (at % PAIR === TEXT) {
      return piece;
    }
    return values[piece] ?? piece;
  });
}

export { type Given, type SlotsIn, filledIn };
