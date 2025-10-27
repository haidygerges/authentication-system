import express from "express";
import dotenv from "dotenv";
import mongoose from "./DB/mongoose.js";
import authRouter from "./routes/auth-routes.js";
import cookieParser from "cookie-parser";
import morgan from "morgan";

dotenv.config();
const app = express();

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));

// Routes
app.use("/api/auth", authRouter);

// Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
