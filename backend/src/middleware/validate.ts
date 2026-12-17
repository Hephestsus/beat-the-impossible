import type { RequestHandler } from "express";
import type { ZodTypeAny, z } from "zod";

/** Validates req.body and replaces it with the parsed value. */
export const validateBody =
  <T extends ZodTypeAny>(schema: T): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) return next(result.error);
    req.body = result.data as z.infer<T>;
    next();
  };
