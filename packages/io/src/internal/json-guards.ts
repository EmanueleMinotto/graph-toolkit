import { type Attributes } from '@graph-sdk/core';
import { ParseError } from '../errors.js';

export type Entry = Readonly<Record<string, unknown>>;

export const isRecord = (value: unknown): value is Entry =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isAttributeValue = (value: unknown): value is string | number | boolean =>
  ['string', 'number', 'boolean'].includes(typeof value);

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new ParseError('Invalid JSON');
  }
}

/** The scalar entries of `entry` outside `reserved`, or `undefined` when there are none. */
export function attributesOf(entry: Entry, reserved: readonly string[]): Attributes | undefined {
  const pairs = Object.entries(entry).flatMap(([key, value]) =>
    !reserved.includes(key) && isAttributeValue(value) ? [[key, value] as const] : [],
  );

  return pairs.length > 0 ? Object.fromEntries(pairs) : undefined;
}
