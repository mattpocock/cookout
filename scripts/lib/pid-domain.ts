import { readFileSync, readlinkSync } from "node:fs";

function pidDomain(): string {
  try {
    const machine = readFileSync("/etc/machine-id", "utf8").trim();
    return `linux:${machine}:${readlinkSync("/proc/self/ns/pid")}`;
  } catch {
    return "";
  }
}

export { pidDomain };
