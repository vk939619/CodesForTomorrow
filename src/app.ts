import cors from "cors";
import express from "express";
import { errorHandler } from "./middleware/errorHandler";
import chatRoutes from "./routes/chatRoutes";
import userRoutes from "./routes/userRoutes";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/chat", chatRoutes);
  app.use("/user", userRoutes);

  app.use(errorHandler);
  return app;
}
