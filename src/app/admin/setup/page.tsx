import { readFile } from "node:fs/promises";
import { join } from "node:path";
import SetupCheck from "./setup-check";

export const dynamic = "force-static";

// The rules are read when the website is built, so this page always has the newest ones.
export default async function SetupPage() {
  return <SetupCheck rules={await readFile(join(process.cwd(), "firestore.rules"), "utf8")} />;
}
