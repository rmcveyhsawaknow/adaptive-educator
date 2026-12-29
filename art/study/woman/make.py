"""Makes all parts of the woman out of the CT scan: python make.py <folder> [first step]. See README.md."""

import os
import subprocess
import sys

here = os.path.dirname(os.path.abspath(__file__))
os.environ["WOMAN_FOLDER"] = os.path.abspath(sys.argv[1])
first = int(sys.argv[2]) if len(sys.argv) > 2 else 1
for name in sorted(os.listdir(here)):
    if name.startswith("step") and int(name[4:6]) >= first:
        print(name, flush=True)
        subprocess.run([sys.executable, os.path.join(here, name)], check=True)
