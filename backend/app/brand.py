"""Render the same SVG master into PDF using its polygons and linear gradients."""

from pathlib import Path
import re
from xml.etree import ElementTree as ET
from reportlab.platypus import Flowable
from reportlab.lib.colors import HexColor

MASTER = Path(__file__).parent / "assets" / "symbol.svg"


def logo_drawing(width=44):
    class Logo(Flowable):
        def __init__(self):
            super().__init__()
            self.width = width
            self.height = width * 224 / 207

        def draw(self):
            root = ET.fromstring(MASTER.read_text())
            gradients = {g.attrib["id"]: g for g in root.findall(".//{*}linearGradient")}
            c = self.canv
            c.saveState()
            c.scale(self.width / 207, self.height / 224)
            c.translate(-230, 239)
            c.scale(1, -1)
            c.setFillColor(HexColor(root.find("{*}rect").attrib["fill"]))
            c.roundRect(230, 15, 207, 224, 20, fill=1, stroke=0)
            for node in root.findall("{*}path"):
                values = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", node.attrib["d"])]
                path = c.beginPath()
                path.moveTo(values[0], values[1])
                for i in range(2, len(values), 2):
                    path.lineTo(values[i], values[i + 1])
                path.close()
                fill = node.attrib["fill"]
                if fill.startswith("url"):
                    gradient = gradients[fill[5:-1]]
                    stops = gradient.findall("{*}stop")
                    c.saveState()
                    c.clipPath(path, stroke=0, fill=0)
                    c.linearGradient(
                        *[float(gradient.attrib[k]) for k in ("x1", "y1", "x2", "y2")],
                        [HexColor(s.attrib["stop-color"]) for s in stops],
                        positions=[float(s.attrib.get("offset", 0)) for s in stops],
                    )
                    c.restoreState()
                else:
                    c.setFillColor(HexColor(fill))
                    c.drawPath(path, stroke=0, fill=1)
            c.restoreState()

    return Logo()
