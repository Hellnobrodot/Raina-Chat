"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual, scrypt } from "node:crypto";

import buildKey from "./session-key.js";
const sessionKey = process.env.RAINA_SESSION_SECRET || buildKey;
const salt = "195a86a11541676bfc3c9a3364061ee7f5a567c861508dc5";
const verifier =
  "9ff9c0f29ce7bbe05c0f4955aba47102c37323dc5012c89facc72a634682e3c5";

async function validPassword(input: string) {
  if (!input || input.length > 256) return false;
  if (process.env.RAINA_TEST_PASSWORD)
    return matches(input, process.env.RAINA_TEST_PASSWORD);
  // Only the built-in numeric owner code tolerates spaces added on paste.
  input = input.trim();
  if (!/^\d{8}$/.test(input)) return false;
  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(
      input,
      salt,
      32,
      { N: 65536, r: 8, p: 1, maxmem: 96 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
  return timingSafeEqual(derived, Buffer.from(verifier, "hex"));
}
const name = "raina-session";
function sign(value: string) {
  return createHmac("sha256", sessionKey).update(value).digest("hex");
}
function matches(a: string, b: string) {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export async function authenticated() {
  const token = (await cookies()).get(name)?.value;
  if (!token) return false;
  const [expiry, signature] = token.split(".");
  return Number(expiry) > Date.now() && matches(signature || "", sign(expiry));
}
const failures: number[] = [];
export async function login(data: FormData) {
  const now = Date.now();
  while (failures.length && failures[0] < now - 60000) failures.shift();
  if (failures.length >= 10) return "Too many attempts. Try again in a minute.";
  failures.push(now);
  if (
    String(data.get("username") || "").trim().toLowerCase() !== "opkdeveloper" ||
    !(await validPassword(String(data.get("password") || "")))
  ) {
    return "Incorrect username or password.";
  }
  failures.length = 0;
  const remember = data.has("remember");
  const seconds = remember ? 604800 : 28800;
  const expiry = String(now + seconds * 1000);
  (await cookies()).set(name, expiry + "." + sign(expiry), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: remember ? seconds : undefined,
  });
  return "";
}
export async function logout() {
  (await cookies()).delete(name);
  redirect("/login");
}
