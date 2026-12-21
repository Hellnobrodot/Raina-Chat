"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "node:crypto";

const name = "raina-session";
function sign(value: string) {
  return createHmac("sha256", process.env.RAINA_SESSION_SECRET!)
    .update(value)
    .digest("hex");
}
function matches(a: string, b: string) {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export async function authenticated() {
  const token = (await cookies()).get(name)?.value;
  if (
    !token ||
    !process.env.RAINA_SESSION_SECRET ||
    !process.env.RAINA_TEST_PASSWORD
  )
    return false;
  const [expiry, signature] = token.split(".");
  return Number(expiry) > Date.now() && matches(signature || "", sign(expiry));
}
const failures: number[] = [];
export async function login(data: FormData) {
  const password = process.env.RAINA_TEST_PASSWORD;
  if (!password || !process.env.RAINA_SESSION_SECRET)
    return "Test access hasn’t been configured on this server.";
  const now = Date.now();
  while (failures.length && failures[0] < now - 60000) failures.shift();
  if (failures.length >= 10) return "Too many attempts. Try again in a minute.";
  if (
    data.get("username") !== "opkdeveloper" ||
    !matches(String(data.get("password")), password)
  ) {
    failures.push(now);
    return "Incorrect username or password.";
  }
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
