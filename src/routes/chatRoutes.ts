import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import * as chatService from "../services/chatService";
import * as messageService from "../services/messageService";

const router = Router();

// POST /chat/create  — create or return existing 1:1 chat
router.post(
  "/create",
  asyncHandler(async (req, res) => {
    const { userAid, userBid } = req.body ?? {};
    const result = await chatService.createOrGetDirectChat(userAid, userBid);
    res.status(result.created ? 201 : 200).json({ chatId: result.chatId });
  })
);

// bonus: create a group
router.post(
  "/group",
  asyncHandler(async (req, res) => {
    const { name, memberIds, createdBy } = req.body ?? {};
    const result = await chatService.createGroupChat(name, memberIds, createdBy);
    res.status(201).json(result);
  })
);

// bonus: add member to group
router.post(
  "/:chatId/members",
  asyncHandler(async (req, res) => {
    const { userId, requestedBy } = req.body ?? {};
    const result = await chatService.addMemberToGroup(
      req.params.chatId,
      userId,
      requestedBy
    );
    res.status(200).json(result);
  })
);

// POST /chat/:chatId/message/send
router.post(
  "/:chatId/message/send",
  asyncHandler(async (req, res) => {
    const { senderId, text } = req.body ?? {};
    const message = await messageService.sendMessage(req.params.chatId, senderId, text);
    res.status(201).json(message);
  })
);

// GET /chat/:chatId/messages?limit=50
router.get(
  "/:chatId/messages",
  asyncHandler(async (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const messages = await messageService.getMessages(req.params.chatId, limit);
    res.json({ messages });
  })
);

// POST /chat/:chatId/message/:messageId/read
router.post(
  "/:chatId/message/:messageId/read",
  asyncHandler(async (req, res) => {
    const { userId } = req.body ?? {};
    const message = await messageService.markMessageRead(
      req.params.chatId,
      req.params.messageId,
      userId
    );
    res.json(message);
  })
);

// POST /chat/:chatId/lastseen
router.post(
  "/:chatId/lastseen",
  asyncHandler(async (req, res) => {
    const { userId, messageId } = req.body ?? {};
    const entry = await messageService.updateLastSeen(
      req.params.chatId,
      userId,
      messageId
    );
    res.json(entry);
  })
);

// handy for checking last seen without another endpoint in the brief
router.get(
  "/:chatId/lastseen/:userId",
  asyncHandler(async (req, res) => {
    const entry = await messageService.getLastSeen(req.params.chatId, req.params.userId);
    res.json({ lastSeen: entry });
  })
);

// bonus: edit message
router.patch(
  "/:chatId/message/:messageId",
  asyncHandler(async (req, res) => {
    const { userId, text } = req.body ?? {};
    const message = await messageService.editMessage(
      req.params.chatId,
      req.params.messageId,
      userId,
      text
    );
    res.json(message);
  })
);

// bonus: soft-delete message
router.delete(
  "/:chatId/message/:messageId",
  asyncHandler(async (req, res) => {
    const userId = (req.body?.userId as string) ?? (req.query.userId as string);
    const message = await messageService.deleteMessage(
      req.params.chatId,
      req.params.messageId,
      userId
    );
    res.json(message);
  })
);

export default router;
