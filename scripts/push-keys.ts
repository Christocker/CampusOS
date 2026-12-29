/** Adds the keys that pop-up notifications need to .env, once. */
import { appendFileSync, readFileSync } from "fs";
import { generateVAPIDKeys } from "web-push";

const env = readFileSync(".env", "utf8");
if (/^VAPID_(PUBLIC|PRIVATE)_KEY=\S/m.test(env)) {
  console.log("Notification keys are already set. Nothing changed.");
} else {
  const { publicKey, privateKey } = generateVAPIDKeys();
  appendFileSync(".env", `${env.endsWith("\n") ? "" : "\n"}\n# Pop-up notifications. Changing these turns them off on every device.\nVAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}\n`);
  console.log("Notification keys added to .env.");
}
