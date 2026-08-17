# dsh-manage-skin

DeepSeek Harness Web GUI 皮肤插件：**皮肤管理** + 原版深海女仆工坊场景 + 内置骑士王（Saber）皮肤包。

本仓库是在原皮肤插件 [dsh-external/dsh-deep-whale](https://github.com/dsh-external/dsh-deep-whale)（`maid-atelier` · 深海女仆工坊）上的迭代，不是官方续作。原插件以 CC BY-NC-SA 4.0 发布，本仓库按相同许可继续分发，署名链见 `NOTICE`。

加载后会占用原插件同一 Cordis 槽位 `ui-skin-maid-atelier`。若 profile 里已经装着原版 maid-atelier，请先卸载再安装本插件。

## 相对原插件增加了什么

- **设置 → 皮肤管理**：目录里可切换默认界面、女仆工坊、骑士王，以及你自己添加的皮肤。
- **三种风格**：完整工坊 / 角色场景 / 仅背景。
- **图层替换**：按槽位上传本地图片（角色、背景、花边、按钮、字标等），各槽位有建议尺寸与大小上限。
- **添加皮肤**：填写名称、简介与强调色，上传素材后成为可切换的自定义包。
- **内置骑士王包**：王庭昼夜背景、阿尔托莉雅立绘 / Q 版，以及蓝金纹章式界面装饰。

选择、自定义皮肤与覆盖保存在浏览器 `localStorage`（键 `dsh-skin-maid-atelier`），不写入 Host `settings.yaml`。

纯展示层客户端插件：`apply()` 设置 `data-dsh-maid-atelier` 作用域；effect 销毁器还原全部 CSS/DOM 写入；不发出 Cordis 事件、不触达模型请求。素材内嵌于 client bundle（数据 URI）。

## 安装

仓库含预构建 `lib/`，git 安装不必再跑构建。

```sh
# 若已安装原版女仆工坊皮肤，先卸掉
dsh plugin --profile web remove @dsh-external/dsh-client-ui-skin-maid-atelier

dsh plugin --profile web add github:GalaxyCcx/dsh-manage-skin
```

本地目录安装：

```sh
git clone https://github.com/GalaxyCcx/dsh-manage-skin.git
dsh plugin --profile web add ./dsh-manage-skin
```

然后 `dsh --profile web`（或 `pnpm dsh web`）启动 Web，在设置里打开皮肤管理，选择「骑士王」或继续用女仆工坊。

## 开发

```sh
pnpm install
pnpm test
pnpm build
```

脚手架（`tsdown` 客户端打包预设）来自 [dsh-external/dsh-web-ui](https://github.com/dsh-external/dsh-web-ui)。本仓库同时分发源码与预构建 `lib/`。

## 许可

[CC BY-NC-SA 4.0](LICENSE)。禁止商业性使用。完整署名链与 Fate 角色权利声明见 `NOTICE`。

骑士王包为非官方同人素材，Fate 及相关角色的商标与著作权归 Type-Moon 等权利方所有，本插件与 Type-Moon 无任何关联。
