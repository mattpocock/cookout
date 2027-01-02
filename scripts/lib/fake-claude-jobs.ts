import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

interface Job {
  readonly job: string;
  readonly pid: string;
  readonly state: Readonly<Record<string, string>>;
}

interface Killing {
  readonly job: string;
  readonly sessions: string;
}

const IDLE = "--idle";
const IDLE_DETAIL = " (idle — send a prompt to start)";

function detailFor(prompt: string): string {
  if (prompt === "") {
    return IDLE_DETAIL;
  }
  return "";
}

function sessionWords(prompt: string): readonly string[] {
  if (prompt === "") {
    return ["--session", IDLE, "--resume"];
  }
  return ["--session", "--resume"];
}

function writeJob({ job, pid, state }: Job): void {
  mkdirSync(job, { recursive: true });
  writeFileSync(path.join(job, "pid"), pid);
  writeFileSync(path.join(job, "state.json"), JSON.stringify(state));
}

function isIdleJob(job: string): boolean {
  const file = path.join(job, "state.json");
  return existsSync(file) && readFileSync(file, "utf8").includes(IDLE_DETAIL);
}

function stopMark(stopping: string): string {
  if (isIdleJob(stopping)) {
    return "unstoppable-idle";
  }
  return "unstoppable";
}

function killJob({ job, sessions }: Killing): void {
  const file = path.join(job, "pid");
  if (existsSync(file)) {
    const pid = readFileSync(file, "utf8");
    process.kill(Number(pid), "SIGKILL");
    rmSync(path.join(sessions, `${pid}.json`), { force: true });
  }
}

export { IDLE, detailFor, killJob, sessionWords, stopMark, writeJob };
