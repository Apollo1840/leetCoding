# 观解网站维护

[栏目树](site.json)定义页面顺序、正文标题和资源。正文与题卡见[内容维护](content/README.md)。站点资源按用途放在 `assets/css/`、`assets/js/` 和 `assets/figures/`。浏览器以生成的 HTML 为基准解析相对链接。

## 本地构建

从当前目录运行以下命令，或在仓库根目录执行脚本时加上 `html/` 前缀。

```sh
python3 -m pip install -r lantai/requirements.txt
python3 lantai/build.py
python3 lantai/build.py --check
python3 -B -m unittest discover -s lantai/tests
```

修改栏目、正文、模板、脚本或样式后重新构建，提交源码以及本目录下生成的 HTML。仓库根目录的入口跳转到本目录的 `index.html`，后者根据栏目顺序生成。

## 验证与发布

在仓库根目录启动 `python3 -m http.server 8766 --bind 127.0.0.1`，访问[本地导航检查](http://127.0.0.1:8766/html/tests/navigation.html)。检查覆盖正文、目录、题卡和三个屏幕宽度。

[发布流程](../.github/workflows/pages.yml)验证生成页，运行浏览器检查，再导出静态站点。仓库根入口和 Markdown 笔记另行复制，以保留原网址。

## 复用兰台

将 [lantai](lantai/README.md) 整个目录复制到新站点，按其说明提供站点配置和正文。观解的题卡、算法演示和[浏览器测试](tests/navigation.html)由本站维护。
