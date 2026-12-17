import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { unauthorized } from "../utils/errors.js";

export interface AuthUser {
  id: string;
  username: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(user: AuthUser): string {
  return jwt.sign({ sub: user.id, username: user.username }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

function readUser(header?: string): AuthUser | undefined {
  if (!header?.startsWith("Bearer ")) return undefined;
  try {
    const payload = jwt.verify(header.slice(7), config.JWT_SECRET) as jwt.JwtPayload;
    if (typeof payload.sub !== "string") return undefined;
    return { id: payload.sub, username: String(payload.username) };
  } catch {
    return undefined;
  }
}

/** Attaches req.user when a valid token is present; never rejects. */
export const optionalAuth: RequestHandler = (req, _res, next) => {
  req.user = readUser(req.headers.authorization);
  next();
};

export const requireAuth: RequestHandler = (req, _res, next) => {
  req.user = readUser(req.headers.authorization);
  if (!req.user) return next(unauthorized());
  next();
};
