"""Draw the shared DI master SVG as vectors in PDF reports."""

from pathlib import Path
import re
from xml.etree import ElementTree as ET

from reportlab.lib.colors import HexColor
from reportlab.platypus import Flowable

MASTER = Path(__file__).parent / "assets" / "symbol.svg"


def logo_drawing(width=44):
    root = ET.parse(MASTER).getroot()
    x, y, w, h = map(float, root.attrib["viewBox"].split())

    class Logo(Flowable):
        def __init__(self):
            super().__init__()
            self.width = width
            self.height = width * h / w

        def draw(self):
            canvas = self.canv
            canvas.saveState()
            canvas.translate(0, self.height)
            canvas.scale(self.width / w, -self.width / w)
            canvas.translate(-x, -y)
            for node in root.iter():
                if node.tag.split("}")[-1] != "path":
                    continue
                canvas.setFillColor(HexColor(node.attrib["fill"]))
                path = canvas.beginPath()
                # Master uses absolute M/L/C/Z only; preserve its negative space.
                tokens = re.findall(r"[MLCZ]|-?\d+(?:\.\d+)?", node.attrib["d"])
                pos = 0
                while pos < len(tokens):
                    command = tokens[pos]
                    pos += 1
                    count = {"M": 2, "L": 2, "C": 6, "Z": 0}[command]
                    values = list(map(float, tokens[pos : pos + count]))
                    pos += count
                    if command == "M":
                        path.moveTo(*values)
                    elif command == "L":
                        path.lineTo(*values)
                    elif command == "C":
                        path.curveTo(*values)
                    else:
                        path.close()
                canvas.drawPath(path, fill=1, stroke=0, fillMode=0)
            canvas.restoreState()

    return Logo()
