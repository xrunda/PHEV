# 增程车和插混车到底什么区别？

<p align="center">
  <a href="https://raw.githubusercontent.com/xrunda/PHEV/main/docs/media/demo.mp4"><img src="docs/media/cover.png" width="31%" alt="增程车和插混车到底什么区别？点击查看完整视频"></a>
  <a href="https://raw.githubusercontent.com/xrunda/PHEV/main/docs/media/demo.mp4"><img src="docs/media/preview.gif" width="64%" alt="传动机构模拟动画，点击查看完整视频"></a>
</p>

<p align="center">
  <a href="https://raw.githubusercontent.com/xrunda/PHEV/main/docs/media/demo.mp4"><strong>▶ 观看完整模拟视频（3 分 39 秒）</strong></a> · <a href="docs/media/demo.mp4">MP4 文件（41 MB）</a>
</p>

用支持 WebGL 2 的浏览器打开 dist/index.html 即可离线体验。无需安装依赖或登录。页面右上角有操作指南，数字键 1、2、3 切换实验，空格暂停。模型可旋转、缩放和点选。

## 建议体验路线

1. 停车发电，关闭发动机，拖动加速踏板，再开启发动机并调节发电功率。面板直接显示电池在充电还是放电。
2. 在加装直驱里先装两只齿轮，试转曲轴。再装花键毂和滑套组件，接合后再次试转。静态装配实验自动找正齿位。装配视图为便于观察临时移除下游组件。可以反向拆卸。
3. 在同步接合里点「转得一样快，为什么还接不上？」。先试着接上，看两排齿顶住。接着让橙色齿轮多转一点，再推入蓝色滑套。模型左上角可以切换固定视角和跟随蓝色滑套的视角。退出时恢复原实验。

## 工程

### Cloudflare Workers 部署

仓库根目录的 wrangler.jsonc 指定发布 dist 静态文件。Cloudflare 构建命令为 `npm run build`，部署命令为 `npx wrangler deploy`，Worker 名称为 `phev`。本项目无需 Cloudflare Vite 插件。部署前可执行 `npx wrangler deploy --dry-run` 检查配置，此命令不会发布网站。

使用 Node 22.12+ 或 24，执行 npm ci 后用 npm run dev 启动。npm run build 内联脚本、样式及程序化模型，重新生成 dist/index.html。npm test 运行力学与功率模型测试。浏览器回归用 npx playwright install chromium，再执行 node verify.mjs 和 node preview.mjs。也可通过 CHROME_PATH 指定已有 Chromium 可执行文件。截图写入 outputs。

- sim.js 处理转速、相位、同步、扭矩分配与电池功率差额。
- model.js 生成 Three.js 几何体、传动层级、观察视角和路径动画。长度单位按毫米设计。
- main.js 处理三套实验快照、装配顺序、相机操作与界面。index.html 和 style.css 是入口与布局。

## 教学边界

依据随附 PRD 文末的理想、三菱和雷诺案例组合设计。没有复刻特定车型。典型增程式与支持机械直驱的单挡串并联插混是本实验的两个对象，犬牙接合仅代表一种方案。两级 20/40 齿、2 米滚动周长、6 组接合齿、5 rpm 接合容差与 70% 直驱分担均为示例。平行轴正负号按视图约定，面板显示转速幅值。用统一 1/24 转速展示旋转，微调为示意性的相位校正。齿廓、绕组、轴承和差速器内部简化，装配为教学分件，无加工公差和碰撞求解。蓝色短带沿电线移动，橙色短带标注机械传动路径，可透过外壳观察。车速采用台架给定值，忽略转换损耗、容量、温度与车辆纵向动力学。不能用于车型效率或维修决策。未进行实物尺寸比对、真机手机测试或学习效果研究。

## 手拨与慢动作

将指针移到轮胎上，按住上下拖动，或使用工作台左下角「手拨车轮」。此实验独立暂停动力输入，两轮等速同向转动，圈数显示本次净转角的绝对值。白色箭头显示最近一次转向，反向拖动即切换。装好四组零件后可切换接合与断开，切换时自动对齿并从零重新计数。「返回实验」恢复进入前的工况。

在实验 03 点「转得不一样快会怎样？」观看两排齿相撞、弹开和正确接合的对比。使用几何接触位置与预设慢动作，未求解材料形变或冲击力。右上角音效默认关闭，使用 Web Audio 合成转动声和短促的金属提示音，没有使用实车录音。

构建后运行 `node motion.mjs` 验证交互，`node zoom.mjs` 验证指针缩放。

## 爆炸视图

点工作台左下角「爆炸视图」暂停当前实验。拖动滑块控制拆分程度，也可以用播放键自动展开或收回。点零件或从列表选择，查看作用、单独旋转观察，或让它随整机归位。切换「典型增程」和「串并联插混」后，点「哪些是插混多出来的零件？」再组装直驱机构。点「一键复原」回到进入前的实验，结构切换不改变实验二的安装进度。

exploded.js 按教学用途将模型分成 75 组，插混视图另有 6 组直驱零件。成组螺栓、绕组和电路板等作为整体观察，线束和台架在拆分时隐藏。展开顺序用于观察空间关系。构建后运行 `node breakdown.mjs` 验证桌面和窄屏交互。
