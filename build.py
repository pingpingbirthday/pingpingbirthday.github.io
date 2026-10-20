#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把 index.html + style.css + content.js + main.js 打包成
一个自包含的单文件：dist/birthday.html

用法：
    python3 build.py

以后改文案：还是只改 content.js，然后重新跑一次 python3 build.py。
"""

import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "dist")
OUT_FILE = os.path.join(OUT_DIR, "birthday.html")


def read(name):
    with open(os.path.join(HERE, name), "r", encoding="utf-8") as f:
        return f.read()


def main():
    html = read("index.html")
    css = read("style.css")
    content = read("content.js")
    main_js = read("main.js")

    # 缩进一下，方便以后在 dist 里调试
    def indent(text):
        return "\n".join("  " + line if line.strip() else line
                         for line in text.splitlines())

    style_tag = "<style>\n" + indent(css) + "\n</style>"
    content_tag = '<script>\n' + indent(content) + '\n</script>'
    main_tag = '<script>\n' + indent(main_js) + '\n</script>'

    # 逐个替换（用 lambda 避免反斜杠转义问题）
    html, n1 = re.subn(r'<link rel="stylesheet" href="style\.css">',
                       lambda m: style_tag, html)
    html, n2 = re.subn(r'<script src="content\.js"></script>',
                       lambda m: content_tag, html)
    html, n3 = re.subn(r'<script src="main\.js"></script>',
                       lambda m: main_tag, html)

    if (n1, n2, n3) != (1, 1, 1):
        print("⚠️  替换数量不对：style=%d content=%d main=%d" % (n1, n2, n3),
              file=sys.stderr)
        print("   请检查 index.html 里的标签写法是否被改过。", file=sys.stderr)
        return 1

    os.makedirs(OUT_DIR, exist_ok=True)
    with open(OUT_FILE, "w", encoding="utf-8") as f:
        f.write(html)

    size = os.path.getsize(OUT_FILE)
    print("✅ 已生成 %s" % os.path.relpath(OUT_FILE, HERE))
    print("   %.1f KB，单文件自包含，双击即可打开" % (size / 1024.0))
    return 0


if __name__ == "__main__":
    sys.exit(main())
