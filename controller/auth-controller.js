import User from "../models/user.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { sendEmail } from "../utils/sendEmail.js";
import bcrypt from "bcrypt";

// ✅ تسجيل مستخدم جديد + إرسال إيميل تفعيل
export const register = async (req, res) => {
  try {
    const { firstName, lastName, userName, email, password } = req.body;

    // تحقق من صحة الإيميل
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    // تحقق من قوة الباسورد
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          "Password must be at least 8 characters and include uppercase, lowercase, number, and symbol.",
      });
    }

    // تحقق لو الإيميل مستخدم
    const exist = await User.findOne({ email });
    if (exist) return res.status(400).json({ message: "Email already exists" });

    const verificationToken = crypto.randomBytes(32).toString("hex");

    const user = await User.create({
      firstName,
      lastName,
      userName,
      email,
      password,
      verificationToken,
    });

    const verifyUrl = `http://localhost:5000/api/auth/verify/${verificationToken}`;
    await sendEmail({
      email,
      subject: "Verify your account",
      message: `<p>Hello ${firstName},</p>
        <p>Click <a href="${verifyUrl}">here</a> to verify your email.</p>`,
    });

    res.status(201).json({
      message: "User registered successfully. Please verify your email.",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ تفعيل الإيميل
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    const user = await User.findOne({ verificationToken: token });
    if (!user) return res.status(400).json({ message: "Invalid token" });

    user.isVerified = true;
    user.verificationToken = undefined;
    await user.save();

    res.set('Content-Type', 'text/html');
      res.status(200).send(`
             <h1>Email verified successfully 🎉</h1>
              <p>You can now login</p>
             `);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ تسجيل الدخول
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.isVerified)
      return res.status(403).json({ message: "Please verify your email first" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ message: "Invalid credentials" });

    // ما بنرجعش توكن، بس رسالة نجاح
    res.json({ message: "Login successful" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ نسيت كلمة المرور — يرسل كود 6 أرقام بالإيميل
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();

    user.resetCode = resetCode;
    user.resetCodeExpire = Date.now() + 15 * 60 * 1000; // صالح 15 دقيقة
    await user.save();

    await sendEmail({
      email,
      subject: "Password Reset Code",
      message: `<p>Hello ${user.firstName},</p>
        <p>Your password reset code is:</p>
        <h2>${resetCode}</h2>
        <p>This code will expire in 15 minutes.</p>`,
    });

    res.json({ message: "Reset code sent to your email" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ إعادة تعيين كلمة المرور — يتحقق من الكود ويحدث الباسورد
export const resetPassword = async (req, res) => {
  try {
    const { email, code, password } = req.body;

    const user = await User.findOne({
      email,
      resetCode: code,
      resetCodeExpire: { $gt: Date.now() },
    });

    if (!user)
      return res.status(400).json({ message: "Invalid or expired code" });

    // تحقق من قوة الباسورد
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          "Password must be at least 8 characters and include uppercase, lowercase, number, and symbol.",
      });
    }

    user.password = password;
    user.resetCode = undefined;
    user.resetCodeExpire = undefined;
    await user.save();

    res.json({ message: "Password reset successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
