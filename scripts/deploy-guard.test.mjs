import { describe, expect, it } from "vitest";
import { deployProblems } from "./deploy-guard.mjs";

const goodEnv = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_abc123",
};
const example = {
  name: ".env.example",
  text: "# Never put the secret key (sb_secret_...) in any file\nNEXT_PUBLIC_SUPABASE_URL=\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=\n",
};

describe("deployProblems", () => {
  it("passes with clean .env files and a publishable key", () => {
    expect(deployProblems({ envFiles: [example], env: goodEnv })).toEqual([]);
    expect(deployProblems({ envFiles: [], env: goodEnv })).toEqual([]);
  });

  it("refuses an .env file that sets SUPABASE_SECRET_KEY, whatever its value", () => {
    for (const text of ["SUPABASE_SECRET_KEY=sb_secret_x", "export SUPABASE_SECRET_KEY = abc", "SUPABASE_SECRET_KEY="]) {
      const problems = deployProblems({ envFiles: [{ name: ".env.local", text }], env: goodEnv });
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain(".env.local sets SUPABASE_SECRET_KEY");
      expect(problems[0]).toContain("Wrangler secret");
    }
  });

  it("refuses any value that starts with sb_secret_, quoted or not, CRLF or not", () => {
    const text = 'FOO=1\r\nOTHER_KEY="sb_secret_DUMMY"\r\nBAR=2';
    const problems = deployProblems({ envFiles: [{ name: ".env", text }], env: goodEnv });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(".env sets OTHER_KEY");
    expect(problems[0]).not.toContain("sb_secret_DUMMY");
  });

  it("ignores comments that mention a secret key", () => {
    const text = "# SUPABASE_SECRET_KEY=sb_secret_x\n  # sb_secret_y";
    expect(deployProblems({ envFiles: [{ name: ".env", text }], env: goodEnv })).toEqual([]);
  });

  it("refuses a payment secret in any .env file, without repeating it", () => {
    for (const key of ["PAYMENT_CONFIRM_SECRET", "KHALTI_SECRET_KEY", "ESEWA_SECRET_KEY"]) {
      const problems = deployProblems({ envFiles: [{ name: ".env.local", text: `${key}="s3cretvalue"` }], env: goodEnv });
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain(`.env.local sets ${key}`);
      expect(problems[0]).not.toContain("s3cretvalue");
    }
  });

  it("allows empty payment keys and eSewa's public test key", () => {
    const text = 'PAYMENT_CONFIRM_SECRET=\nKHALTI_SECRET_KEY="" # not yet\nESEWA_SECRET_KEY="8gBm/:&EnhH.1/q"';
    expect(deployProblems({ envFiles: [{ name: ".env", text }], env: goodEnv })).toEqual([]);
  });

  it("requires both public Supabase values", () => {
    const problems = deployProblems({ envFiles: [], env: {} });
    expect(problems).toHaveLength(2);
    expect(problems[0]).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(problems[1]).toContain("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  });

  it("refuses a publishable key that is not sb_publishable_", () => {
    for (const key of ["sb_secret_abc", "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.x", "anything"]) {
      const problems = deployProblems({ envFiles: [], env: { ...goodEnv, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } });
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain("must be the publishable key");
      expect(problems[0]).not.toContain(key);
    }
  });
});
