"""Build a standalone photography handbook with a copy of this folder."""
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from bs4 import BeautifulSoup

PACKAGE = Path(__file__).resolve().parents[1]


class NavigationTest(unittest.TestCase):
    def test_handbook(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "handbook"
            shutil.copytree(PACKAGE, root / "lantai")
            source = root / "content"
            source.mkdir()
            command = [sys.executable, "-B", str(root / "lantai/build.py")]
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
                (root / "site.json").write_text(json.dumps(config))
                subprocess.run(command, cwd=tmp, check=True, capture_output=True)
                return BeautifulSoup((root / "camera.html").read_text(), "html.parser")

            doc = render()
            self.assertEqual([el.text for el in doc.select(".tree-index")], ["1", "1.1", "1.2", "2"])
            self.assertEqual(doc.select_one("summary a")["href"], "camera.html#intro")
            self.assertEqual(doc.select_one("#metering a")["href"], "camera.html#spot")
            self.assertEqual(doc.select_one("#spot h1").text, "点测光")
            subprocess.run([*command, "--check"], cwd=tmp, check=True, capture_output=True)
            output = Path(tmp) / "public"
            export = [*command, "--output", str(output)]
            subprocess.run(export, cwd=tmp, check=True, capture_output=True)
            subprocess.run([*export, "--check"], cwd=tmp, check=True, capture_output=True)
            self.assertTrue((output / "index.html").is_file())
            for url in (doc.link["href"], doc.script["src"]):
                self.assertTrue((output / url.split("?")[0]).is_file())
            self.assertFalse((output / "lantai/build.py").exists())

            (source / "camera/spot.html").write_text(
                '<section id="spot-text" data-toc><h2>示例</h2>'
                '<div data-code-language="python"><h3>Python 模板</h3></div>'
                '<div data-code-language="java"><h3>Java 模板</h3></div>'
                '<section id="spot-note" data-toc><h4>测光范围</h4></section></section>'
                '<div><nav data-local-links></nav>'
                '<section id="spot-example" class="problem-card" data-toc>'
                '<h2>例题</h2><h3>解法</h3></section></div>'
                '<section id="spot-practice" data-toc data-no-heading-number>'
                '<h2>练习</h2><h3>延伸练习</h3></section>'
                '<section id="spot-conclusion" data-toc><h2>结语</h2></section>')
            config["number_headings"] = True
            exposure["number_overview"] = False
            doc = render()
            self.assertEqual(doc.select_one("#intro h1").text, "曝光概念")
            self.assertEqual(doc.select_one("#white h1").text, "白平衡")
            self.assertEqual(doc.select_one("#white h2").text, "1 示例")
            self.assertEqual([el.text for el in doc.select("#spot .heading-number")],
                             ["1", "1.1", "1.1", "1.2", "2"])
            self.assertEqual(doc.select_one('[data-lesson-toc="spot"] a[href="#spot-note"]').text,
                             "1.2 测光范围")
            self.assertFalse(doc.select("#spot-example .heading-number"))
            self.assertIsNone(doc.select_one('[data-lesson-toc="spot"] a[href="#spot-example"]'))
            self.assertEqual(doc.select_one('[data-local-links] a[href="#spot-example"]').text, "例题")
            self.assertFalse(doc.select("#spot-practice .heading-number"))
            self.assertEqual(doc.select_one('[data-lesson-toc="spot"] a[href="#spot-practice"]').text,
                             "练习")
            self.assertEqual(doc.select_one("#spot-conclusion h2").text, "2 结语")
            del config["number_headings"]
            del exposure["number_overview"]

            config["homepage"] = "home"
            config["pages"]["home"] = {}
            config["sections"].insert(0, {"page": "home", "article": "start", "title": "课程总览"})
            (source / "home").mkdir()
            (source / "home/start.html").write_text('<a href="{{ site.sections[1].href }}">摄影</a>')
            config["numbering"] = "hierarchical"
            doc = render()
            home = BeautifulSoup((root / "index.html").read_text(), "html.parser")
            self.assertEqual(home.select_one("#start a")["href"], "camera.html")
            self.assertEqual(doc.select_one(".top-link")["href"], "index.html")
            self.assertEqual([el.text for el in doc.select(".tree-index")],
                             ["1.1.1", "1.1.1.0", "1.1.1.1", "1.1.2"])
            self.assertTrue(doc.select_one("#spot .chapter-path").text.startswith("1.1.1.1.1 "))
            config["numbering"] = "none"
            self.assertFalse(render().select(".tree-index"))
            config["homepage"] = "camera"
            with self.assertRaises(subprocess.CalledProcessError):
                render()
            config["homepage"] = "home"
            camera["children"].reverse()
            self.assertEqual(render().select_one(".sidebar nav > a")["href"], "camera.html#white")
            exposure["children"][0]["children"][0]["children"] = [white]
            with self.assertRaises(subprocess.CalledProcessError) as error:
                render()
            self.assertIn("点测光", error.exception.stderr.decode())
