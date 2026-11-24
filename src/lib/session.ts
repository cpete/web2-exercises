import { randomUUID } from "node:crypto";
import type { CookieOptions, Request, Response } from "express";

/** Sehr einfache In-Memory-Sessions (für die Übungen völlig ausreichend). */
export type SessionUser = { id: number; username: string; role: string };

const sessions = new Map<string, SessionUser>();

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie ?? "";
  const result: Record<string, string> = {};
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    result[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return result;
}

/** Legt eine Session an und setzt das Cookie "sid". Gibt die Session-ID zurück. */
export function startSession(res: Response, user: SessionUser, options: CookieOptions = {}): string {
  const sid = randomUUID();
  sessions.set(sid, user);
  res.cookie("sid", sid, { path: "/", ...options });
  return sid;
}

export function sessionId(req: Request): string | undefined {
  const sid = parseCookies(req)["sid"];
  return sid && sessions.has(sid) ? sid : undefined;
}

export function currentUser(req: Request): SessionUser | undefined {
  const sid = sessionId(req);
  return sid ? sessions.get(sid) : undefined;
}
