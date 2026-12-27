"""Produce a stable, inspectable download containing only the skill files."""
from pathlib import Path
import io
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
directory = "ai-project-manager-skills"
target = root / "docs" / f"{directory}.zip"
buffer = io.BytesIO()
with zipfile.ZipFile(buffer, mode="w") as archive:
    for name in ("SKILL.md", "agents/openai.yaml", "LICENSE"):
        path = root / name if name == "LICENSE" else root / "skills" / directory / name
        item = zipfile.ZipInfo(f"{directory}/{name}")
        item.create_system = 3
        item.external_attr = 0o100644 << 16
        archive.writestr(item, path.read_text(encoding="utf-8").encode("utf-8"))
if "--check" in sys.argv:
    if target.read_bytes() != buffer.getvalue():
        sys.exit("Skill ZIP is stale. Run python scripts/skill_zip.py.")
else:
    target.parent.mkdir(exist_ok=True)
    target.write_bytes(buffer.getvalue())
