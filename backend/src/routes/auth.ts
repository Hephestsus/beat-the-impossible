import { Router } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { conflict, notFound, unauthorized } from "../utils/errors.js";

export const authRouter = Router();

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "At least 3 characters")
    .max(20, "At most 20 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers and _"),
  email: z.string().trim().toLowerCase().email("Invalid email").max(120),
  password: z.string().min(6, "At least 6 characters").max(100),
});

const loginSchema = z.object({
  login: z.string().trim().min(1, "Enter username or email").max(120),
  password: z.string().min(1, "Enter password").max(100),
});

const publicUser = (u: { id: string; username: string; email: string; bio: string; createdAt: Date }) => ({
  id: u.id,
  username: u.username,
  email: u.email,
  bio: u.bio,
  createdAt: u.createdAt,
});

authRouter.post("/register", validateBody(registerSchema), async (req, res) => {
  const { username, email, password } = req.body as z.infer<typeof registerSchema>;
  const taken = await prisma.user.findFirst({
    where: { OR: [{ username: { equals: username, mode: "insensitive" } }, { email }] },
  });
  if (taken) throw conflict(taken.email === email ? "Email is already registered" : "Username is taken");
  const user = await prisma.user.create({
    data: { username, email, passwordHash: await bcrypt.hash(password, 10), statistics: { create: {} } },
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

authRouter.post("/login", validateBody(loginSchema), async (req, res) => {
  const { login, password } = req.body as z.infer<typeof loginSchema>;
  const user = await prisma.user.findFirst({
    where: { OR: [{ username: { equals: login, mode: "insensitive" } }, { email: login.toLowerCase() }] },
  });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw unauthorized("Wrong username or password");
  res.json({ token: signToken(user), user: publicUser(user) });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) throw notFound("User no longer exists");
  res.json({ user: publicUser(user) });
});
