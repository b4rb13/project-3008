// Project 3008: the setup page.
import { getStatus, say } from "./core.js";
import { initDesktop } from "./desktop.js";
import { initSecrets } from "./secrets.js";
import { initInstaller } from "./installer.js";

const status = await getStatus();
const { fps } = status;
initDesktop();
initSecrets();
initInstaller({ fps, status });

if (fps > 5) {
  setTimeout(() => say(`The community reached 3,008 forks. The port now runs at ${fps} FPS. A ${Math.round((fps / 5 - 1) * 100)}% improvement.`, { title: "Performance update" }), 1500);
}
