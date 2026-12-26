"""One-command verification script: checks all root JS syntax and runs asset audit."""
from pathlib import Path
import subprocess, sys

ROOT = Path(__file__).resolve().parent
SKIP = {"avatar-textures.js", "audio-samples.js"}

def main():
    js_files = sorted(f for f in ROOT.glob("*.js") if f.name not in SKIP)
    failed = []
    for f in js_files:
        res = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True)
        if res.returncode != 0:
            failed.append((f.name, res.stderr.strip()))
    print(f"JS syntax check: {len(js_files) - len(failed)}/{len(js_files)} passed")
    for name, err in failed:
        print(f"  FAIL {name}: {err}")
    print("--- Asset Audit ---")
    subprocess.run([sys.executable, str(ROOT / "audit_assets.py")], check=False)
    sys.exit(1 if failed else 0)

if __name__ == "__main__":
    main()
