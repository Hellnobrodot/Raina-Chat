"use client";
import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { login } from "./actions";
import "./login.css";

export default function Form() {
  const [visible, show] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [happy, smile] = useState(false),
    [look, move] = useState(0);
  return (
    <main className="signin">
      <div className="loginCard">
        <div
          aria-hidden
          className={"scene " + (error ? "sad" : happy ? "happy" : "")}
        >
          <div className="pet" style={{ rotate: look + "deg" }}>
            <svg viewBox="0 0 120 70" style={{ translate: look * 3 + "% 0" }}>
              <defs>
                <radialGradient id="eye" cx=".3" cy=".18">
                  <stop stopColor="#fff" />
                  <stop offset=".24" stopColor="#24213c" />
                  <stop offset="1" stopColor="#090814" />
                </radialGradient>
              </defs>
              {[29, 91].map((x) => (
                <ellipse
                  key={x}
                  cx={x}
                  cy="27"
                  rx="10"
                  ry="14"
                  fill="url(#eye)"
                />
              ))}
              {error || happy ? (
                <path
                  d={error ? "M46 59 Q60 39 74 59" : "M43 47 Q60 69 77 47"}
                  fill="none"
                  stroke="#121020"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              ) : (
                <ellipse
                  cx="60"
                  cy="49"
                  rx="7"
                  ry={look ? 8 : 5}
                  fill="#121020"
                />
              )}
            </svg>
          </div>
        </div>
        <form
          onChange={(e) => {
            fail("");
            const input = e.target;
            if (!(input instanceof HTMLInputElement)) return;
            move(input.value.length ? 1 + (input.value.length % 4) : 0);
          }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const data = new FormData(e.currentTarget);
            wait(true);
            move(0);
            fail("");
            try {
              const msg = await login(data);
              if (msg) {
                fail(msg);
                wait(false);
                return;
              }
              smile(true);
              setTimeout(() => location.replace("/chat"), 1050);
            } catch {
              fail("Couldn’t connect. Please try again.");
              wait(false);
            }
          }}
        >
          <a href="/">
            <img src="/icon.svg" alt="" />
            Raina AI
          </a>
          <h1>Welcome back!</h1>
          <p>Log in to your Raina workspace</p>
          <label>
            Username
            <input
              required
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              readOnly={busy}
            />
          </label>
          <label>
            Password
            <input
              required
              name="password"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              readOnly={busy}
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => show(!visible)}
            >
              {visible ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </label>
          <label>
            <input type="checkbox" name="remember" />
            Remember me for 7 days
          </label>
          <div role="alert">{error}</div>
          <button disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle className="animate-spin" size={18} />
                {happy ? "Opening chat…" : "Checking…"}
              </>
            ) : (
              "Log in"
            )}
          </button>
          <a href="/">← Back to Raina</a>
        </form>
      </div>
    </main>
  );
}
