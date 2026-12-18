import unittest

from scripts.typora_captions import convert


class TyporaTest(unittest.TestCase):
    def test_tasks(self):
        self.assertEqual(convert("- [] todo\n   - [x] done\n- [ ] **next **"),
                         "- [ ] todo\n   - [x] done\n- [ ] **next**")
        for source in ["- [](url)", "```md\n- [] example\n```", "    - [] code"]:
            self.assertEqual(convert(source), source)

    def test_labels(self):
        self.assertEqual(convert("**Pod: **\n- **Message broker: ** --->"),
                         "**Pod:**\n- **Message broker:** --->")
        self.assertEqual(convert("来定义**TripEventPublisher **"),
                         "来定义**TripEventPublisher**")
        self.assertEqual(convert('根据**"第一轮单价"** 和 **"单价"**'),
                         '根据 **"第一轮单价"** 和 **"单价"**')
        self.assertEqual(convert("数组**mappings = [$old_i$, $new_i$ ] **，"),
                         "数组**mappings = [$old_i$, $new_i$ ]**，")

    def test_preserve_literals(self):
        for source in [
            "---\ntitle: '**Pod: **'\n---\n",
            "````go\n**Pod: **\n````",
            "`**Pod: **` and $a ** b ** c$",
            "    **Pod: **",
            r"\*\*Pod: \*\*",
            "**Pods** and **Nodes**",
            "***bold italic***",
        ]:
            self.assertEqual(convert(source), source)
