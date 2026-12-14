# 从一盏灯到“苹果”

[进入课堂](https://two2wolf1-eng.github.io/apple-token-lab/) · [完整 MP4，约 100 MB](https://two2wolf1-eng.github.io/apple-token-lab/files/apple-token-lab-540p.mp4) · [播放完整视频](https://two2wolf1-eng.github.io/apple-token-lab/watch.html) · [只听音频](https://two2wolf1-eng.github.io/apple-token-lab/watch.html?listen=1) · [对照阅读](https://two2wolf1-eng.github.io/apple-token-lab/read.html) · [动手实验](https://two2wolf1-eng.github.io/apple-token-lab/lab.html#bpe)

在纸的左边写下“苹果”，在右边写下 104167。中间先留白。课程从一盏灯的亮与灭开始，一步步讲清楚两个汉字怎样变成一个词表编号。

这是一堂面向中学生的中文计算机入门课，开场和十六章共 2 小时 33 分 41 秒。普通话合成旁白，视频内含中文字幕。可按章节、41 处重点实验或讲稿中的一句话跳转，在播放器和图文之间切换。进度、阅读设置和书签存放在当前浏览器。实验和全文检索都在浏览器里执行。

## 三个可以立即尝试的问题

- [换一个字，看看编码怎样改变。](https://two2wolf1-eng.github.io/apple-token-lab/lab.html#unicode)“苹”和“英”有哪些字节相同？
- [用六条记录训练分词器。](https://two2wolf1-eng.github.io/apple-token-lab/lab.html#bpe)如果再加两条“英”，第一轮会选谁？
- [查一查真实词表。](https://two2wolf1-eng.github.io/apple-token-lab/lab.html#weights)千问的 104167 和教学词表里的 260 怎样各自还原成“苹果”？

## 文件与运行

本站为静态网页。将整个目录放在支持 HTTPS 的静态服务器上，并保留相对路径。配置服务器时，建议将 m3u8 映射为 `application/vnd.apple.mpegurl`，m4s 映射为 `video/iso.segment`。使用本机预览服务器时，通过 HTTP 打开首页，使浏览器可以正常加载分段媒体。

- `index.html` 是课程首页，其他三个入口分别为 `watch.html`、`read.html` 和 `lab.html`。
- `mobile/` 是默认的 540p 流畅版，`media/` 是 1080p 高清版。两者均使用 HLS 分段。随身听只取音频。
- `files/` 存放便于下载的 540p 完整 MP4、讲稿、时间表与字幕。图文和实验使用的数据在 `assets/` 中。

## 来源与许可

播放器优先使用浏览器原生 HLS 或 Media Source Extensions，兼容模式使用 [hls.js 1.7.5](https://github.com/video-dev/hls.js/tree/v1.7.5)，附 [Apache-2.0 许可](licenses/hls-js.txt)。

千问实验使用 [Qwen2.5-7B-Instruct 固定版本](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct/tree/a09a35458c702b33eeacc393d103063234e8bc28) 的分词器数据和七行输入嵌入权重。为便于在网页里计算，合并规则转换为整数对，权重截取为 BF16 数据。Copyright 2024 Alibaba Cloud，附 [Apache-2.0 许可](licenses/qwen.txt)。教学实验的六条记录为人工构造，完整训练语料不在本站。
