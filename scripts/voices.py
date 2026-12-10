"""Generate phrase audio with Microsoft Edge's read-aloud voices (edge-tts).

    .venv/bin/python scripts/voices.py samples          short samples of each voice -> samples/
    .venv/bin/python scripts/voices.py all              every phrase/sign without a file yet
    .venv/bin/python scripts/voices.py all --force      regenerate everything
    .venv/bin/python scripts/voices.py all --only vi-phrase-001,zh-sign-003 --force

Setup once:  python3 -m venv .venv && .venv/bin/pip install edge-tts
Chosen voices live in scripts/voices.json.
"""
import asyncio
import hashlib
import json
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent


def versioned(rel: str, out: Path) -> str:
    """Manifest entry with a content hash, so a re-recorded file gets a new URL and stale offline copies are replaced."""
    return f"{rel}?v={hashlib.md5(out.read_bytes()).hexdigest()[:8]}"

SAMPLE_VOICES = {
    "vi": ["vi-VN-HoaiMyNeural", "vi-VN-NamMinhNeural"],
    "zh": ["zh-CN-XiaoxiaoNeural", "zh-CN-YunxiNeural", "zh-CN-XiaoyiNeural"],
}
SAMPLE_TEXT = {
    "vi": "Xin chào. ... Cảm ơn nhiều. ... Bao nhiêu tiền? ... Nhà vệ sinh ở đâu? ... Cho tôi một bát phở bò. ... ma, mà, má, mả, mã, mạ.",
    "zh": "你好。…… 谢谢。…… 多少钱？…… 厕所在哪里？…… 我要一杯奶茶。…… 不要辣。",
}


async def speak(text: str, voice: str, out: Path, attempts: int = 6) -> None:
    for i in range(attempts):
        try:
            await edge_tts.Communicate(text, voice).save(str(out))
            if out.stat().st_size > 2000:
                return
        except Exception as e:  # rate limiting / network hiccups: back off and retry
            out.unlink(missing_ok=True)
            if i == attempts - 1:
                raise RuntimeError(f"{voice}: {text!r}: {e}") from e
        await asyncio.sleep(2 * (i + 1))


async def samples() -> None:
    d = ROOT / "samples"
    d.mkdir(exist_ok=True)
    for lang, voices in SAMPLE_VOICES.items():
        for v in voices:
            out = d / f"{v}.mp3"
            await speak(SAMPLE_TEXT[lang], v, out)
            print("sample", out.relative_to(ROOT))


async def generate_all(force: bool, only: set[str] | None) -> None:
    chosen = json.loads((ROOT / "scripts/voices.json").read_text())
    manifest_path = ROOT / "src/audio/manifest.json"
    manifest = json.loads(manifest_path.read_text())
    jobs = []
    for lang in ("vi", "zh"):
        items = json.loads((ROOT / f"src/content/{lang}.json").read_text())
        (ROOT / "public/audio" / lang).mkdir(parents=True, exist_ok=True)
        for item in items:
            if only and item["id"] not in only:
                continue
            rel = f"{lang}/{item['id']}.mp3"
            out = ROOT / "public/audio" / rel
            if not force and out.exists() and out.stat().st_size > 2000:
                manifest[item["id"]] = versioned(rel, out)
                continue
            jobs.append((item, rel, out, chosen[lang]))

    def save_manifest():
        manifest_path.write_text(json.dumps(dict(sorted(manifest.items())), indent=1, ensure_ascii=False) + "\n")

    # Two requests at a time: more than that and the service starts refusing.
    done, failed = 0, []
    sem = asyncio.Semaphore(2)

    async def run(item, rel, out, voice):
        nonlocal done
        async with sem:
            try:
                await speak(item["text"], voice, out)
            except RuntimeError as e:
                failed.append(item["id"])
                print("failed:", e, flush=True)
                return
        manifest[item["id"]] = versioned(rel, out)
        done += 1
        if done % 25 == 0:
            save_manifest()
            print(f"{done}/{len(jobs)} files…", flush=True)

    await asyncio.gather(*(run(*j) for j in jobs))
    save_manifest()
    print(f"Generated {done} files; manifest has {len(manifest)} entries.")
    if failed:
        print("Re-run to retry these:", ",".join(failed))


if __name__ == "__main__":
    args = sys.argv[1:]
    cmd = args[0] if args else ""
    only = set(args[args.index("--only") + 1].split(",")) if "--only" in args else None
    if cmd == "samples":
        asyncio.run(samples())
    elif cmd == "all":
        asyncio.run(generate_all("--force" in args, only))
    else:
        print(__doc__)
