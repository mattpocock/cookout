export const sdkStrings = {
  "sdk.badBody": "{method} {path} returned a body that doesn't match the protocol.",
  "sdk.badEvent": "GET {path} sent a {event} event that doesn't match the protocol.",
  "sdk.noErrorBody": "{method} {path} failed with {status} and no error body.",
  "sdk.urlMissing":
    "Set COOKOUT_URL to the cookout server's address. The cookout CLI also uses the board `cookout login` last chose.",
} as const satisfies Readonly<Record<string, string>>;
