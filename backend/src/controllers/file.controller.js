const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 40, folder, search } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (folder) where.folder = folder;
    if (search) where.originalName = { contains: search };

    const [total, items] = await Promise.all([
      prisma.file.count({ where }),
      prisma.file.findMany({
        where,
        include: { uploader: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
    ]);
    return success(res, items, 200, { page: Number(page), limit: Number(limit), total });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const upload = async (req, res) => {
  try {
    if (!req.file) return error(res, 'No file uploaded', 400);

    const folder = req.file.mimetype.startsWith('image/') ? 'images'
      : req.file.mimetype.startsWith('video/') ? 'videos' : 'documents';

    const fileUrl = `${process.env.BACKEND_URL || 'http://localhost:4000'}/uploads/${folder}/${req.file.filename}`;

    const file = await prisma.file.create({
      data: {
        workspaceId: req.workspace.id,
        uploadedBy: req.user.userId,
        name: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        path: req.file.path,
        folder,
        url: fileUrl,
      },
    });
    return success(res, file, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const remove = async (req, res) => {
  try {
    const file = await prisma.file.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
    });
    if (!file) return error(res, 'File not found', 404);

    try { fs.unlinkSync(file.path); } catch {}
    await prisma.file.delete({ where: { id: file.id } });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const uploadMultiple = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) return error(res, 'No files uploaded', 400);

    const results = [];
    for (const reqFile of req.files) {
      const folder = reqFile.mimetype.startsWith('image/') ? 'images'
        : reqFile.mimetype.startsWith('video/') ? 'videos' : 'documents';
      const fileUrl = `${process.env.BACKEND_URL || 'http://localhost:4000'}/uploads/${folder}/${reqFile.filename}`;
      const file = await prisma.file.create({
        data: {
          workspaceId: req.workspace.id,
          uploadedBy: req.user.userId,
          name: reqFile.filename,
          originalName: reqFile.originalname,
          mimeType: reqFile.mimetype,
          size: reqFile.size,
          path: reqFile.path,
          folder,
          url: fileUrl,
        },
      });
      results.push(file);
    }
    return success(res, results, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, upload, uploadMultiple, remove };
