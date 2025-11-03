import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import config from "./config.js";

const app = express();
app.use(cors());
app.use(express.json());

// قاعدة بيانات مؤقتة في الذاكرة
const users = [];
const transactions = [];

// تسجيل مستخدم جديد
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ message: "البريد مستخدم مسبقاً" });
  }
  const hashed = await bcrypt.hash(password, 10);
  const user = { id: uuidv4(), name, email, password: hashed, balance: 0 };
  users.push(user);
  res.json({ message: "تم التسجيل بنجاح ✅" });
});

// تسجيل الدخول
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email);
  if (!user) return res.status(400).json({ message: "المستخدم غير موجود" });
  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ message: "كلمة المرور خاطئة" });
  const token = jwt.sign({ id: user.id }, "secret123", { expiresIn: "2h" });
  res.json({ token, user });
});

// تحويل الأموال
app.post("/transfer", (req, res) => {
  const { fromEmail, toEmail, amount } = req.body;
  const sender = users.find(u => u.email === fromEmail);
  const receiver = users.find(u => u.email === toEmail);
  if (!sender || !receiver) return res.status(404).json({ message: "المستخدم غير موجود" });
  if (sender.balance < amount) return res.status(400).json({ message: "رصيد غير كافٍ" });
  sender.balance -= amount;
  receiver.balance += amount;
  transactions.push({ id: uuidv4(), fromEmail, toEmail, amount, date: new Date() });
  res.json({ message: "تم التحويل بنجاح 💸" });
});

// فحص الحالة
app.get("/status", (req, res) => {
  res.send(`<h2>✅ RedaPay Server is running on port ${config.port}</h2>`);
});

app.listen(config.port, () => {
  console.log(`✅ RedaPay running on http://localhost:${config.port}`);
});
