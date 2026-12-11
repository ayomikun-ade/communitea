import { NextResponse } from 'next/server';

export class BodyTooLargeError extends Error {
  constructor() {
    super('Request body too large');
    this.name = 'BodyTooLargeError';
  }
}

/** 1 MB: a published deck is usually under 50 KB, so this only stops abuse. */
export const MAX_JSON_BYTES = 1_000_000;

/** Reads a JSON body, refusing anything over `maxBytes` before parsing it. */
export async function readJson(req: Request, maxBytes = MAX_JSON_BYTES): Promise<unknown> {
  const declared = Number(req.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new BodyTooLargeError();
  const text = await req.text();
  if (text.length > maxBytes) throw new BodyTooLargeError();
  return JSON.parse(text);
}

export const TOO_LARGE = () =>
  NextResponse.json({ error: 'That upload is too large.' }, { status: 413 });
