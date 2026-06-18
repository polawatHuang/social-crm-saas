const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');
const { emitToConversation, emitToWorkspace } = require('../socket');
const path = require('path');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const { conversationId } = req.params;

    const [total, messages] = await Promise.all([
      prisma.message.count({ where: { conversationId } }),
      prisma.message.findMany({
        where: { conversationId },
        include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
        orderBy: { createdAt: 'asc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
    ]);

    return success(res, messages, 200, { page: Number(page), limit: Number(limit), total });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const send = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content, contentType = 'TEXT' } = req.body;

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: req.user.userId,
        senderType: 'AGENT',
        content,
        contentType,
      },
      include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
    });

    await prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date(), status: 'OPEN' },
    });

    emitToConversation(conversationId, 'message:new', message);
    emitToWorkspace(req.workspace.id, 'message:new', message);

    return success(res, message, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const addNote = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content } = req.body;

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: req.user.userId,
        senderType: 'AGENT',
        content,
        contentType: 'TEXT',
        isInternal: true,
      },
      include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
    });

    emitToConversation(conversationId, 'message:new', message);
    return success(res, message, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const sendAttachment = async (req, res) => {
  try {
    if (!req.file) return error(res, 'No file uploaded', 400);
    const { conversationId } = req.params;

    const isImage = req.file.mimetype.startsWith('image/');
    const isVideo = req.file.mimetype.startsWith('video/');
    const contentType = isImage ? 'IMAGE' : isVideo ? 'VIDEO' : 'FILE';

    const fileUrl = `/uploads/${isImage ? 'images' : isVideo ? 'videos' : 'documents'}/${req.file.filename}`;

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: req.user.userId,
        senderType: 'AGENT',
        contentType,
        attachmentUrl: fileUrl,
      },
      include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
    });

    await prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    });

    emitToConversation(conversationId, 'message:new', message);
    return success(res, message, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, send, addNote, sendAttachment };
