/**
 * Creates an admin account, or resets the password of an existing one.
 * Usage: npm run create-admin
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });
rl.on("SIGINT", () => process.exit(130));

function ask(question: string, secret = false): Promise<string> {
  return new Promise((resolve) => {
    hidden = false;
    rl.question(question, (answer) => {
      if (secret) process.stdout.write("\n");
      hidden = false;
      resolve(answer);
    });
    hidden = secret;
  });
}

async function main() {
  const email = z
    .string()
    .email("That is not a valid email address.")
    .max(254)
    .parse((await ask("Email: ")).trim().toLowerCase());

  const existing = await prisma.user.findUnique({ where: { email } });
  let name = existing?.name ?? "";
  if (existing) {
    const reply = await ask(
      `${existing.name} already uses this email. Make them an admin with a new password? (y/N) `,
    );
    if (reply.trim().toLowerCase() !== "y") return console.log("Nothing changed.");
  } else {
    name = (await ask("Your name: ")).trim().toUpperCase() || "ADMIN";
  }

  const password = await ask("Password (hidden, at least 10 characters): ", true);
  if (password.length < 10) throw new Error("Use at least 10 characters.");
  // bcrypt ignores everything past 72 bytes, and login rejects longer input.
  if (Buffer.byteLength(password) > 72) throw new Error("Password is too long.");
  if ((await ask("Repeat password: ", true)) !== password) {
    throw new Error("The passwords do not match.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: "ADMIN" },
    create: { name, email, passwordHash, role: "ADMIN" },
  });
  console.log(`Done. Sign in with ${email}.`);
}

main()
  .catch((err) => {
    const message = err instanceof z.ZodError ? err.issues[0]?.message : err.message;
    console.error(`Error: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
