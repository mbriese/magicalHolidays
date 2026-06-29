import leoProfanity from "leo-profanity";

// Base English word list from the maintained leo-profanity package.
leoProfanity.loadDictionary("en");

// Project-specific tweaks. Add words to flag, or exempt false positives here.
const EXTRA_WORDS: string[] = [];
const ALLOW_WORDS: string[] = [];
if (EXTRA_WORDS.length) leoProfanity.add(EXTRA_WORDS);
if (ALLOW_WORDS.length) leoProfanity.remove(ALLOW_WORDS);

const BAD_WORDS = new Set<string>(leoProfanity.list());

// How profane words are displayed once masked.
//  - REVEAL_START: number of leading characters to keep visible
//  - REVEAL_END:   number of trailing characters to keep visible
//  - MASK_CHAR:    character used for the masked portion
// Defaults give the common style: first letter shown, rest asterisks
// (e.g. "shit" -> "s***", "fuuuck" -> "f*****"). Set REVEAL_END = 1 for
// a first-and-last style ("s**t"), or both to 0 to fully mask.
const REVEAL_START = 1;
const REVEAL_END = 1;
const MASK_CHAR = "*";

function maskToken(token: string): string {
  const len = token.length;
  const start = Math.min(REVEAL_START, len);
  const end = Math.min(REVEAL_END, Math.max(0, len - start));
  const maskedLen = len - start - end;

  // Word too short to partially reveal without exposing it — mask it fully.
  if (maskedLen <= 0) return MASK_CHAR.repeat(len);

  return token.slice(0, start) + MASK_CHAR.repeat(maskedLen) + (end > 0 ? token.slice(len - end) : "");
}

// Common "leetspeak" character substitutions, mapped back to letters.
const LEET_MAP: Record<string, string> = {
  "@": "a",
  "4": "a",
  "8": "b",
  "3": "e",
  "9": "g",
  "6": "g",
  "1": "i",
  "!": "i",
  "0": "o",
  "5": "s",
  "$": "s",
  "7": "t",
};

// A token is a run of letters/digits plus the leet symbols we understand.
const TOKEN_RE = /[A-Za-z0-9@$!]+/g;

// Produce candidate normalized forms of a token for dictionary lookup.
// We match whole tokens (not substrings) to avoid the "Scunthorpe problem"
// where innocent words like "class" or "assistant" contain a bad substring.
function normalize(token: string): string[] {
  const lower = token.toLowerCase();
  let leet = "";
  for (const ch of lower) leet += LEET_MAP[ch] ?? ch;

  const letters = leet.replace(/[^a-z]/g, "");
  if (!letters) return [];

  // Collapse elongated runs ("shiiit" -> "shit") as a second candidate.
  const collapsed = letters.replace(/(.)\1+/g, "$1");
  return letters === collapsed ? [letters] : [letters, collapsed];
}

function isProfaneToken(token: string): boolean {
  return normalize(token).some((candidate) => BAD_WORDS.has(candidate));
}

/** Returns true if the text contains any profanity. */
export function containsProfanity(text: string | null | undefined): boolean {
  if (!text) return false;
  TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(text)) !== null) {
    if (isProfaneToken(match[0])) return true;
  }
  return false;
}

/** Replaces any profane words with same-length asterisks, leaving the rest intact. */
export function cleanProfanity(text: string): string {
  if (!text) return text;
  return text.replace(TOKEN_RE, (token) =>
    isProfaneToken(token) ? maskToken(token) : token
  );
}

/** Convenience wrapper for nullable/optional string fields. */
export function cleanMaybe<T extends string | null | undefined>(value: T): T {
  if (typeof value !== "string") return value;
  return cleanProfanity(value) as T;
}
