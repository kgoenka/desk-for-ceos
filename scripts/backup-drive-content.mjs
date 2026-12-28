import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOC_ID = process.env.DRIVE_CMS_DOC_ID || '1X7c5Vo476pKXZeaXYBjhHWSPB-ZRA8zclClnXpSnvXE';
const OUT_FILE = path.resolve(__dirname, '..', 'backups', 'google-drive', 'desk-for-ceos-content.txt');

async function main() {
  const url = `https://docs.google.com/document/d/${DOC_ID}/export?format=txt`;
  const res = await fetch(url, { redirect: 'follow' });
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok || contentType.includes('text/html')) {
    console.log(
      `Note: Live export requires link-viewing or Admin OAuth sync. Existing backup retained at ${OUT_FILE}`
    );
    return;
  }
  const text = await res.text();
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, text, 'utf8');
  console.log(`Saved ${text.length} bytes from Desk for CEOs Content (${DOC_ID}) -> ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
