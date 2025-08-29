# 3D Heart of Hearts - 三维爱心项目

这是一个使用React + TypeScript + Vite构建的三维爱心可视化项目。

## 数学公式

本项目使用以下参数方程来生成三维爱心曲面：
- x = sin(u) * (15*sin(v) - 4*sin(3v))
- y = 8*cos(u)
- z = sin(u) * (15*cos(v) - 5*cos(2v) - 2*cos(3v) - cos(v))

其中 u ∈ [0, π], v ∈ [0, 2π]

## 功能特性

- 🎨 三维爱心曲面渲染
- 💖 每个点都是小爱心形状
- 🎛️ 实时参数调节（u步数、v步数、爱心大小）
- 🔄 自动旋转功能
- 🖱️ 鼠标交互（拖拽旋转、滚轮缩放）
- 📸 PNG导出功能
- ⚡ 高密度预设

## 安装和运行

### 前提条件
确保已安装 Node.js (推荐版本 18+)

### 安装依赖
```bash
npm install
# 或
pnpm install
```

### 开发模式
```bash
npm run dev
# 或
pnpm dev
```

### 构建生产版本
```bash
npm run build
# 或
pnpm build
```

## 使用说明

1. **参数调节**：使用左上角的控制面板调节渲染参数
2. **视角控制**：鼠标拖拽旋转视角，滚轮缩放
3. **自动旋转**：勾选"spin"选项启用自动旋转
4. **导出图片**：点击"导出 PNG"按钮保存当前画面
5. **高密度模式**：点击"高密度预设"获得更精细的渲染效果

## 技术栈

- React 18
- TypeScript
- Vite
- HTML5 Canvas
- 纯数学计算（无第三方3D库）

## 项目结构

```
├── src/
│   ├── App.tsx          # 主组件
│   ├── App.css          # 样式文件
│   ├── main.tsx         # 入口文件
│   └── index.css        # 全局样式
├── index.html           # HTML模板
├── package.json         # 项目配置
├── tsconfig.json        # TypeScript配置
├── vite.config.ts       # Vite配置
└── README.md           # 说明文档
```