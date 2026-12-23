import { spawn } from "node:child_process";
const children = ["worker","frontend"].map(name => spawn("npm",
  ["run", name === "frontend" && process.argv[2] === "preview" ? "preview" : "dev", "-w", name],
  {stdio:"inherit", detached:true}));
function stop() {
  for (const child of children) if (child.exitCode === null && !child.signalCode)
    try { process.kill(-child.pid, "SIGTERM"); } catch {}
}
for (const child of children) child.on("exit",code => { if(code) process.exitCode=code; stop(); });
process.on("SIGINT",stop);
process.on("SIGTERM",stop);
