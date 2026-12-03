import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import * as chatService from "../services/chatService";
import * as userService from "../services/userService";

const router = Router();

// helpers so you can actually test without manually inserting rows
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { name, email } = req.body ?? {};
    const user = await userService.createUser(name, email);
    res.status(201).json(user);
  })
);

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const users = await userService.listUsers();
    res.json({ users });
  })
);

// GET /user/:userId/chats
router.get(
  "/:userId/chats",
  asyncHandler(async (req, res) => {
    const chats = await chatService.listUserChats(req.params.userId);
    res.json({ chats });
  })
);

export default router;
