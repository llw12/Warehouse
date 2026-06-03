# Warehouse

一个基于 Node.js、Express、MongoDB 和 Mongoose 的简单仓库管理 RESTful API 项目。

项目支持商品入库、出库记录的增删改查、分页查询、库存汇总统计，并支持将库存汇总导出为 Excel 和 PDF 文件。

## 技术栈

- Node.js
- Express 5
- MongoDB
- Mongoose
- CORS
- ExcelJS
- PDFKit
- Nodemon

项目入口文件是 `server.js`，开发启动命令是 `npm run dev`，生产/普通启动命令是 `npm start`。项目依赖和脚本定义在 `package.json` 中。 

## 功能说明

本项目围绕商品库存记录提供接口。每条商品记录包含：

- 商品编号：`productNo`
- 名称：`name`
- 型号：`model`
- 单价：`price`
- 入库数量：`inQuantity`
- 入库时间：`inTime`
- 出库数量：`outQuantity`
- 出库时间：`outTime`

商品模型定义在 `models/Product.js` 中，使用 Mongoose Schema 约束字段类型、必填项、最小值和默认值。

## 项目结构

```text
Warehouse/
├── models/
│   └── Product.js
├── routes/
│   └── productRoutes.js
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

## 环境要求

请先安装：

- Node.js
- npm
- MongoDB

项目默认连接本地 MongoDB：

```text
mongodb://127.0.0.1:27017/warehouse_db
```

服务默认监听端口：

```text
3000
```

## 安装依赖

在项目根目录执行：

```bash
npm install
```

## 启动 MongoDB

请先确保 MongoDB 服务已经启动。

如果使用本机 MongoDB，确认 MongoDB 正在监听：

```text
127.0.0.1:27017
```

也可以使用 MongoDB Compass 连接：

```text
mongodb://127.0.0.1:27017/warehouse_db
```

## 启动项目

开发模式启动：

```bash
npm run dev
```

普通模式启动：

```bash
npm start
```

启动成功后，控制台会输出：

```text
服务器已启动：http://localhost:3000
MongoDB 连接成功
```

浏览器访问：

```text
http://localhost:3000/
```

正常会返回：

```text
仓库管理 API 服务运行中
```

## API 接口

接口统一前缀：

```text
/api/products
```

### 1. 新增商品记录

```http
POST /api/products
```

请求示例：

```json
{
  "productNo": "P001",
  "name": "键盘",
  "model": "K-100",
  "price": 99,
  "inQuantity": 100,
  "inTime": "2026-05-31T10:00:00.000Z",
  "outQuantity": 20,
  "outTime": "2026-05-31T12:00:00.000Z"
}
```

响应示例：

```json
{
  "code": 200,
  "message": "新增成功",
  "data": {
    "productNo": "P001",
    "name": "键盘",
    "model": "K-100",
    "price": 99,
    "inQuantity": 100,
    "outQuantity": 20
  }
}
```

说明：

- `productNo`、`name`、`model`、`price` 为必填字段。
- `inQuantity` 和 `outQuantity` 默认值为 `0`，且不能小于 `0`。
- `inTime` 默认值为当前时间。

### 2. 分页查询商品记录

```http
GET /api/products?page=1
```

说明：

- 每页固定返回 `10` 条。
- 按 `createdAt` 倒序排列。

响应示例：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "page": 1,
    "pageSize": 10,
    "total": 25,
    "totalPages": 3,
    "list": []
  }
}
```

### 3. 修改单条商品记录

```http
PUT /api/products/:id
```

请求示例：

```json
{
  "name": "机械键盘",
  "price": 129,
  "outQuantity": 30
}
```

说明：

- `:id` 是 MongoDB 自动生成的 `_id`。
- 接口使用 `findByIdAndUpdate` 修改单条记录。
- `runValidators: true` 会在修改时继续执行 Schema 校验。

### 4. 删除单条商品记录

```http
DELETE /api/products/:id
```

说明：

- `:id` 是 MongoDB 自动生成的 `_id`。
- 删除成功后会返回被删除的数据。
- 如果商品不存在，返回 `404`。

### 5. 汇总统计库存

```http
GET /api/products/statistics/summary
```

返回每种商品的库存汇总信息：

```json
{
  "code": 200,
  "message": "汇总统计成功",
  "data": [
    {
      "productNo": "P001",
      "name": "键盘",
      "model": "K-100",
      "price": 99,
      "stock": 80
    }
  ]
}
```

库存计算规则：

```text
库存 = 入库数量合计 - 出库数量合计
```

后端使用 MongoDB 聚合管道 `$group`、`$project`、`$subtract` 和 `$sort` 实现汇总统计。

### 6. 导出库存汇总 Excel

```http
GET /api/products/export/summary/excel
```

该接口会下载 Excel 文件：

```text
库存汇总.xlsx
```

Excel 内容包含：

- 商品编号
- 名称
- 型号
- 单价
- 库存

后端使用 `exceljs` 生成工作簿，并设置表头、列宽、边框和居中样式。

### 7. 导出库存汇总 PDF

```http
GET /api/products/export/summary/pdf
```

该接口会下载 PDF 文件：

```text
库存汇总.pdf
```

PDF 内容包含库存汇总统计表。后端使用 `pdfkit` 生成 PDF，并尝试从 Windows 字体目录查找可用中文字体。

当前查找的字体包括：

```text
C:/Windows/Fonts/NotoSansSC-VF.ttf
C:/Windows/Fonts/simhei.ttf
C:/Windows/Fonts/simfang.ttf
C:/Windows/Fonts/STSONG.TTF
C:/Windows/Fonts/Deng.ttf
```

如果没有找到可用中文字体，接口会返回错误：

```json
{
  "code": 500,
  "message": "导出 PDF 失败",
  "error": "未找到可用的中文 TTF 字体"
}
```

## Apifox 测试建议

可以在 Apifox 中创建以下接口：

```text
POST   http://localhost:3000/api/products
GET    http://localhost:3000/api/products?page=1
GET    http://localhost:3000/api/products/statistics/summary
GET    http://localhost:3000/api/products/export/summary/excel
GET    http://localhost:3000/api/products/export/summary/pdf
PUT    http://localhost:3000/api/products/:id
DELETE http://localhost:3000/api/products/:id
```

新增商品后，可以复制响应里的 `_id`，用于修改和删除接口。

## 示例测试流程

### 1. 新增入库记录

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d "{\"productNo\":\"P001\",\"name\":\"键盘\",\"model\":\"K-100\",\"price\":99,\"inQuantity\":100,\"outQuantity\":20}"
```

### 2. 查询分页列表

```bash
curl "http://localhost:3000/api/products?page=1"
```

### 3. 查询库存汇总

```bash
curl "http://localhost:3000/api/products/statistics/summary"
```

### 4. 下载 Excel

```bash
curl -o stock-summary.xlsx "http://localhost:3000/api/products/export/summary/excel"
```

### 5. 下载 PDF

```bash
curl -o stock-summary.pdf "http://localhost:3000/api/products/export/summary/pdf"
```

## 常见问题

### 1. MongoDB 连接失败

请检查：

```text
MongoDB 服务是否启动
MongoDB 是否监听 127.0.0.1:27017
server.js 中的连接字符串是否正确
```

项目当前连接字符串为：

```text
mongodb://127.0.0.1:27017/warehouse_db
```

### 2. PDF 下载后打不开

请确认后端是否报错。如果出现 `write after end` 或 PDF 文件损坏，通常和响应流重复结束、PDF 流错误处理或字体问题有关。当前代码已经使用 `doc.pipe(res)` 并在写完内容后调用 `doc.end()`。

### 3. PDF 中文显示异常

PDFKit 默认字体不支持中文。项目会自动查找 Windows 系统中的中文字体。如果运行环境不是 Windows，或者没有对应字体，需要调整 `getPdfChineseFontPath()` 中的字体路径。

### 4. Mongoose 更新接口警告

如果看到类似：

```text
[MONGOOSE] Warning: the `new` option is deprecated
```

可以使用：

```js
returnDocument: "after"
```

替代旧的：

```js
new: true
```

当前路由代码中修改接口已经使用 `returnDocument: "after"`。

## package.json 脚本

```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}
```

## License

ISC