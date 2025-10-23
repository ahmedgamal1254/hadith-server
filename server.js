import express from "express";
import fs from "fs";
import cors from "cors";
import axios from "axios";

const app = express();
app.use(cors());

// ✅ Endpoint: عرض جميع الكتب
app.get("/books", (req, res) => {
  const books = JSON.parse(fs.readFileSync("./books.json", "utf-8"));
  res.json({
    total: books.length,
    data: books
  });
});

// ✅ Endpoint: عرض أحاديث كتاب واحد مع pagination
const hadithCache = {};

app.get("/books/:id", async (req, res) => {
  const { id } = req.params;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;

  const books = JSON.parse(fs.readFileSync("./books.json", "utf-8"));
  const book = books.find((b) => b.id === parseInt(id));

  if (!book) return res.status(404).json({ message: "Book not found" });

  try {
    // ✅ لو الكتاب متخزن بالفعل في الكاش، نستخدمه
    if (!hadithCache[id]) {
      console.log(`📥 Fetching hadith file for book ${book.name}...`);
      const { data } = await axios.get(book.downloadUrl);
      hadithCache[id] = Array.isArray(data)
        ? data
        : data.hadiths || data.data || [];
      console.log(`✅ Cached ${hadithCache[id].length} hadiths for ${book.name}`);
    }

    const hadiths = hadithCache[id];

    // pagination
    const start = (page - 1) * limit;
    const end = start + limit;
    const paginated = hadiths.slice(start, end);

    res.json({
      book: { id: book.id, name: book.name, totalHadiths: hadiths.length },
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(hadiths.length / limit),
      },
      data: paginated,
    });
  } catch (err) {
    res.status(500).json({
      error: "Error fetching hadith data",
      details: err.message,
    });
  }
});

app.listen(5000, () => {
  console.log("✅ Server running on http://localhost:5000");
});
