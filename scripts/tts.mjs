// Generate phrase audio with Azure text-to-speech (free tier F0).
//
//   node scripts/tts.mjs samples                       short samples of each voice → samples/
//   node scripts/tts.mjs all                           every phrase/sign without a file yet
//   node scripts/tts.mjs all --force                   regenerate everything
//   node scripts/tts.mjs all --only vi-phrase-001,zh-sign-003 --force
//
// Reads AZURE_SPEECH_KEY and AZURE_SPEECH_REGION from .env.local (never committed).
// Chosen voices live in scripts/voices.json.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const VOICES = {
  vi: ['vi-VN-HoaiMyNeural', 'vi-VN-NamMinhNeural'],
  zh: ['zh-CN-XiaoxiaoNeural', 'zh-CN-YunxiNeural', 'zh-CN-XiaochenNeural'],
};

const SAMPLE_TEXT = {
  vi: ['Xin chào', 'Cảm ơn nhiều', 'Bao nhiêu tiền?', 'Nhà vệ sinh ở đâu?', 'Cho tôi một bát phở bò', 'ma, mà, má, mả, mã, mạ'],
  zh: ['你好', '谢谢', '多少钱？', '厕所在哪里？', '我要一杯奶茶', '不要辣'],
};

const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** SSML for one utterance; pass an array to join several with a pause. */
export function buildSsml(text, voice) {
  const locale = voice.split('-').slice(0, 2).join('-');
  const body = (Array.isArray(text) ? text : [text]).map(escapeXml).join('<break time="800ms"/>');
  return `<speak version="1.0" xml:lang="${locale}"><voice name="${voice}">${body}</voice></speak>`;
}

export function parseEnv(text) {
  const out = {};
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !line.trim().startsWith('#')) out[m[1]] = m[2];
  }
  return out;
}

async function loadCreds() {
  let env = {};
  try { env = parseEnv(await readFile(path.join(ROOT, '.env.local'), 'utf8')); } catch { /* fall back to process env */ }
  const key = process.env.AZURE_SPEECH_KEY || env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION || env.AZURE_SPEECH_REGION;
  if (!key || key.startsWith('paste') || !region) {
    throw new Error('Put AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in .env.local first.');
  }
  return { key, region };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function synth({ key, region }, ssml, attempt = 0) {
  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'travel-phrases-audio',
    },
    body: ssml,
  });
  if (res.status === 429 && attempt < 6) {
    await sleep(2000 * (attempt + 1));
    return synth({ key, region }, ssml, attempt + 1);
  }
  if (!res.ok) throw new Error(`Azure TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return Buffer.from(await res.arrayBuffer());
}

const exists = (p) => access(p).then(() => true, () => false);

async function samples(creds) {
  const dir = path.join(ROOT, 'samples');
  await mkdir(dir, { recursive: true });
  for (const lang of ['vi', 'zh']) {
    for (const voice of VOICES[lang]) {
      const file = path.join(dir, `${voice}.mp3`);
      await writeFile(file, await synth(creds, buildSsml(SAMPLE_TEXT[lang], voice)));
      console.log('sample', file);
    }
  }
}

async function all(creds, { force, only }) {
  const chosen = JSON.parse(await readFile(path.join(__dirnameScripts(), 'voices.json'), 'utf8'));
  const manifestPath = path.join(ROOT, 'src/audio/manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const jobs = [];
  for (const lang of ['vi', 'zh']) {
    const items = JSON.parse(await readFile(path.join(ROOT, `src/content/${lang}.json`), 'utf8'));
    await mkdir(path.join(ROOT, 'public/audio', lang), { recursive: true });
    for (const item of items) {
      if (only && !only.includes(item.id)) continue;
      const rel = `${lang}/${item.id}.mp3`;
      const file = path.join(ROOT, 'public/audio', rel);
      if (!force && (await exists(file))) { manifest[item.id] = rel; continue; }
      jobs.push({ item, rel, file, voice: chosen[lang] });
    }
  }
  let done = 0;
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      await writeFile(job.file, await synth(creds, buildSsml(job.item.text, job.voice)));
      manifest[job.item.id] = job.rel;
      if (++done % 25 === 0) console.log(`${done} files…`);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(manifestPath, JSON.stringify(sorted, null, 1) + '\n');
  console.log(`Generated ${done} files; manifest has ${Object.keys(sorted).length} entries.`);
}

function __dirnameScripts() {
  return path.dirname(fileURLToPath(import.meta.url));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [cmd, ...rest] = process.argv.slice(2);
  const force = rest.includes('--force');
  const onlyIdx = rest.indexOf('--only');
  const only = onlyIdx >= 0 ? rest[onlyIdx + 1].split(',') : null;
  const creds = await loadCreds();
  if (cmd === 'samples') await samples(creds);
  else if (cmd === 'all') await all(creds, { force, only });
  else console.log('usage: node scripts/tts.mjs samples | all [--force] [--only id,id]');
}
