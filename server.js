const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const productRoutes = require("./routes/productRoutes");

const app = express();

app.use(cors());
app.use(express.json());

mongoose
  .connect("mongodb://127.0.0.1:27017/warehouse_db")
  .then(() => {
    console.log("MongoDB 连接成功");
  })
  .catch((error) => {
    console.error("MongoDB 连接失败：", error);
  });

app.use("/api/products", productRoutes);

app.get("/", (req, res) => {
  res.send("仓库管理 API 服务运行中");
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`服务器已启动：http://localhost:${PORT}`);
});