"""Exercise the generator with content independent of the algorithm site."""
import json
import tempfile
import unittest
from pathlib import Path

from bs4 import BeautifulSoup

from lantai.build import ROOT, build


class NavigationTest(unittest.TestCase):
    def test_handbook(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp)
            (source / "camera").mkdir()
            for key in ("intro", "spot", "average", "white"):
                (source / "camera" / f"{key}.html").write_text(
                    f'<section id="{key}-text" data-toc><h2>示例</h2></section>')
            exposure = {
                "label": "曝光", "article": "intro", "title": "曝光概念",
                "children": [{"label": "测光", "id": "metering", "children": [
                    {"article": "spot", "title": "点测光"},
                    {"article": "average", "title": "平均测光"},
                ]}],
            }
            white = {"article": "white", "title": "白平衡"}
            camera = {"label": "摄影", "page": "camera", "children": [exposure, white]}
            config = {
                "brand": "光影", "language": "zh-CN", "overview": "综述", "toc": "目录",
                "sections": [{"label": "手册", "children": [camera]}],
                "pages": {"camera": {"styles": [], "scripts": []}},
            }

            def render():
                (source / "site.json").write_text(json.dumps(config))
                pages = build(source, ROOT / "html")
                return BeautifulSoup(pages[Path("html/camera.html")], "html.parser")

            doc = render()
            self.assertEqual([el.text for el in doc.select(".tree-index")], ["1", "1.1", "1.2", "2"])
            self.assertEqual(doc.select_one("summary a")["href"], "camera.html#intro")
            self.assertEqual(doc.select_one("#metering a")["href"], "camera.html#spot")
            self.assertEqual(doc.select_one("#spot h1").text, "点测光")
            self.assertNotIn("LeetCode", str(doc))
            camera["children"].reverse()
            self.assertEqual(render().select_one(".sidebar nav > a")["href"], "camera.html#white")
            exposure["children"][0]["children"][0]["children"] = [white]
            with self.assertRaisesRegex(ValueError, "点测光"):
                render()
