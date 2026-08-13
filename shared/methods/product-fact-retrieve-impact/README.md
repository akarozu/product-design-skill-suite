# 事实检索与影响分析接入

阶段 2 在分析前使用。本文件只定义阶段衔接；检索、候选抽取和渐进建设的具体规则以 `product-fact-source-workflow/retrieve-and-impact-analysis.md` 为准。

读取 `working/intake.md`、事实源索引/术语表、待生效登记、专项方法和 `templates/product-fact-context-pack.md`；按需读取相关对象卡、原型、页面、PRD、截图、源码或测试材料。

输出：

```text
requirements/iterations/{iteration-id}/working/product-fact-context.md
```

从输入提取对象后，按专项方法检索直接与间接影响。事实源不足时，只建设本次决策所需的最小对象集：自动提取证据候选，仅对阻塞缺口索取最小证据。输出必须区分当前事实、待生效依赖、候选、缺口/冲突和直接/间接/不受影响范围，并给出回归建议。
