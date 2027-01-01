"""Scan the tracked snapshot without printing findings or honoring PR exclusions."""
from pathlib import Path
import subprocess
import sys
import tempfile


def env_file(path):
    name = Path(path).name.lower()
    return name.endswith(".env") or ".env." in name


def scan(binary):
    paths = subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")
    if any(env_file(path) for path in paths):
        sys.exit("Tracked .env file detected. Remove it and rotate exposed credentials.")
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        snapshot = root / "snapshot"
        snapshot.mkdir()
        subprocess.run(["git", "checkout-index", "--all", f"--prefix={snapshot}/"], check=True)
        config = root / "rules.toml"
        config.write_text("[extend]\nuseDefault = true\n")
        subprocess.run([binary, "dir", str(snapshot), "--redact", "--config", str(config),
                        "--ignore-gitleaks-allow", "--gitleaks-ignore-path", str(root)], check=True)


if __name__ == "__main__":
    scan(sys.argv[1])
