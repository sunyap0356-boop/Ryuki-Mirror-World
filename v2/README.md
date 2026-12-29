# 镜世界 V2.0 Alpha 1 · 角色检视

合并并发布后，用 Safari 打开 [独立入口](https://sunyap0356-boop.github.io/Ryuki-Mirror-World/v2/)。页面包含打包的 Three.js，使用时无需安装任何工具。

1. 轻点「从文件导入角色 GLB」，选择「选取文件」或「浏览」，从 iCloud 云盘或「我的 iPhone / iPad」选择内嵌纹理的 GLB。
2. 单指旋转，双指缩放或平移。全身和背面可重置视角。
3. 在部件菜单选择头盔、腰带、背甲或龙召机。对于 Tripo 拆分的 GLB，从节点列表按编号预览网格或组，再点「绑定所选节点」。父子节点不能同时绑定。合并成单个网格的不同区域不能分开选择。
4. 独立 GLB 可通过对应行「替换」导入。没有挂点和绑定时，新件在模型根节点下加载。可拖动滑块或输入数字，调整相对尺寸、局部 XYZ 位移和旋转角度。变换围绕资产原点进行。重置变换可撤销调整，还原可移除替换件。
5. 模型在浏览器内解析，不上传，刷新后清空。

可选自动识别名为 Helmet、Belt、BackArmor、DragVisor，独立挂点追加 _Socket。使用 Y 向上、正面 +Z。替换件限刚性网格。支持内嵌 PNG/JPEG，未配置 Draco、KTX2、Meshopt。需要 WebGL 2。帧率受设备、贴图及网格复杂度影响。

维护时在 v2 目录使用 npm ci 和 npm run build 更新 studio.js。发布使用相对路径，不依赖 node_modules、外部 CDN 或新增 Pages 工作流。Three.js 许可见 THREE-LICENSE.txt。
