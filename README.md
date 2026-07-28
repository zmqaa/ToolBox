# Tool

一个纯前端的常用工具箱，无需登录或后端服务，数据仅在浏览器本地处理。

在线使用：[tool.zmqaa.com](https://tool.zmqaa.com)

## 功能

- JSON 查看与结构对比
- SQL 格式化
- 时间戳转换
- 密码生成器
- 颜色转换
- 批量图片压缩

图片读取、压缩、预览和 ZIP 打包均在浏览器本地完成，不会上传到服务器。

## 本地运行

要求 Node.js 20.19 或更高版本。

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
```

构建结果位于 `dist/`，可以部署到任意静态文件服务器。

## 技术栈

Vue 3、TypeScript、Vite、Pinia、Vue Router。

## License

MIT
