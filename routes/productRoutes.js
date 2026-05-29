const express = require("express");
const Product = require("../models/Product");
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");
const fs = require("fs");

const router = express.Router();

function getPdfChineseFontPath() {
  const fontPaths = [
    "C:/Windows/Fonts/NotoSansSC-VF.ttf",
    "C:/Windows/Fonts/simhei.ttf",
    "C:/Windows/Fonts/simfang.ttf",
    "C:/Windows/Fonts/STSONG.TTF",
    "C:/Windows/Fonts/Deng.ttf"
  ];

  return fontPaths.find((fontPath) => fs.existsSync(fontPath));
}

async function getProductSummary() {
  const result = await Product.aggregate([
    {
      $group: {
        _id: {
          productNo: "$productNo",
          name: "$name",
          model: "$model",
          price: "$price"
        },
        totalInQuantity: { $sum: "$inQuantity" },
        totalOutQuantity: { $sum: "$outQuantity" }
      }
    },
    {
      $project: {
        _id: 0,
        productNo: "$_id.productNo",
        name: "$_id.name",
        model: "$_id.model",
        price: "$_id.price",
        stock: {
          $subtract: ["$totalInQuantity", "$totalOutQuantity"]
        }
      }
    },
    {
      $sort: {
        productNo: 1
      }
    }
  ]);

  return result;
}


/**
 * 1. 新增单条商品信息
 * POST /api/products
 */
router.post("/", async (req, res) => {
  try {
    const product = await Product.create(req.body);

    res.status(201).json({
      code: 200,
      message: "新增成功",
      data: product
    });
  } catch (error) {
    res.status(400).json({
      code: 400,
      message: "新增失败",
      error: error.message
    });
  }
});



/**
 * 4. 分页查询所有商品信息
 * GET /api/products?page=1
 * 每页 10 条
 */
router.get("/", async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = 10;
    const skip = (page - 1) * pageSize;

    const total = await Product.countDocuments();

    const list = await Product.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    res.json({
      code: 200,
      message: "查询成功",
      data: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
        list
      }
    });
  } catch (error) {
    res.status(500).json({
      code: 500,
      message: "查询失败",
      error: error.message
    });
  }
});

/**
 * 5. 汇总统计接口
 * GET /api/products/statistics/summary
 *
 * 返回：
 * 商品编号、名称、型号、单价、库存
 * 库存 = 入库数量 - 出库数量
 */
router.get("/statistics/summary", async (req, res) => {
  try {
    const result = await getProductSummary();

    res.json({
      code: 200,
      message: "汇总统计成功",
      data: result
    });
  } catch (error) {
    res.status(500).json({
      code: 500,
      message: "汇总统计失败",
      error: error.message
    });
  }
});

/**
 * 6. 导出汇总统计 Excel
 * GET /api/products/export/summary/excel
 */
router.get("/export/summary/excel", async (req, res) => {
  try {
    const summaryList = await getProductSummary();

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("库存汇总");

    worksheet.columns = [
      { header: "商品编号", key: "productNo", width: 20 },
      { header: "名称", key: "name", width: 20 },
      { header: "型号", key: "model", width: 20 },
      { header: "单价", key: "price", width: 15 },
      { header: "库存", key: "stock", width: 15 }
    ];

    summaryList.forEach((item) => {
      worksheet.addRow({
        productNo: item.productNo,
        name: item.name,
        model: item.model,
        price: item.price,
        stock: item.stock
      });
    });

    worksheet.getRow(1).font = {
      bold: true
    };

    worksheet.getRow(1).alignment = {
      vertical: "middle",
      horizontal: "center"
    };

    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" }
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: "center"
        };
      });
    });

    const fileName = encodeURIComponent("库存汇总.xlsx");

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${fileName}`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({
      code: 500,
      message: "导出 Excel 失败",
      error: error.message
    });
  }
});

/**
 * 7. 导出汇总统计 PDF
 * GET /api/products/export/summary/pdf
 */
router.get("/export/summary/pdf", async (req, res) => {
  try {
    const summaryList = await getProductSummary();

    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const fontPath = getPdfChineseFontPath();

    if (!fontPath) {
      return res.status(500).json({
        code: 500,
        message: "导出 PDF 失败",
        error: "未找到可用的中文 TTF 字体"
      });
    }

    doc.on("error", (error) => {
      console.error(error);
      if (!res.headersSent) {
        res.status(500).json({
          code: 500,
          message: "导出 PDF 失败",
          error: error.message
        });
      } else if (!res.writableEnded) {
        res.end();
      }
    });

    doc.registerFont("ChineseFont", fontPath);
    doc.font("ChineseFont");

    const fileName = encodeURIComponent("库存汇总.pdf");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${fileName}`);

    // 1. 直接 pipe 到 response
    doc.pipe(res);

    // 3. 写 PDF 内容
    doc.fontSize(18).text("库存汇总统计表", { align: "center" });
    doc.moveDown();

    // 表格标题
    const startX = 50, rowHeight = 30;
    let startY = 110;

    const columns = [
      { title: "商品编号", key: "productNo", width: 100 },
      { title: "名称", key: "name", width: 100 },
      { title: "型号", key: "model", width: 100 },
      { title: "单价", key: "price", width: 80 },
      { title: "库存", key: "stock", width: 80 }
    ];

    function drawRow(rowData, y, isHeader = false) {
      let x = startX;
      columns.forEach(col => {
        doc.rect(x, y, col.width, rowHeight).stroke();
        doc.fontSize(isHeader ? 11 : 10).text(String(rowData[col.key] ?? ""), x + 5, y + 9, { width: col.width - 10, align: "center" });
        x += col.width;
      });
    }

    drawRow(columns.reduce((acc, c) => ({ ...acc, [c.key]: c.title }), {}), startY, true);
    startY += rowHeight;

    summaryList.forEach(item => {
      if (startY + rowHeight > 780) {
        doc.addPage();
        startY = 50;
        drawRow(columns.reduce((acc, c) => ({ ...acc, [c.key]: c.title }), {}), startY, true);
        startY += rowHeight;
      }
      drawRow(item, startY);
      startY += rowHeight;
    });

    // 4. 结束 PDF 流
    doc.end();

  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.status(500).json({ code: 500, message: "导出 PDF 失败", error: error.message });
    }
  }
});

/**
 * 2. 删除单条商品信息
 * DELETE /api/products/:id
 */
router.delete("/:id", async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        code: 404,
        message: "商品不存在"
      });
    }

    res.json({
      code: 200,
      message: "删除成功",
      data: product
    });
  } catch (error) {
    res.status(500).json({
      code: 500,
      message: "删除失败",
      error: error.message
    });
  }
});

/**
 * 3. 修改单条商品信息
 * PUT /api/products/:id
 */
router.put("/:id", async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
    {
        returnDocument: "after",
        runValidators: true
    }

    );

    if (!product) {
      return res.status(404).json({
        code: 404,
        message: "商品不存在"
      });
    }

    res.json({
      code: 200,
      message: "修改成功",
      data: product
    });
  } catch (error) {
    res.status(400).json({
      code: 400,
      message: "修改失败",
      error: error.message
    });
  }
});

module.exports = router;
