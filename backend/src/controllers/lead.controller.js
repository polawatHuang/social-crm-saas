const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { stage } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (stage) where.stage = stage;

    const leads = await prisma.lead.findMany({
      where,
      include: { customer: { select: { id: true, name: true, avatarUrl: true, phone: true, email: true, lastActivityAt: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    return success(res, leads);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const get = async (req, res) => {
  try {
    const lead = await prisma.lead.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
      include: { customer: true },
    });
    if (!lead) return error(res, 'Lead not found', 404);
    return success(res, lead);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const lead = await prisma.lead.create({
      data: { ...req.body, workspaceId: req.workspace.id },
      include: { customer: true },
    });
    return success(res, lead, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const lead = await prisma.lead.update({
      where: { id: req.params.id },
      data: req.body,
      include: { customer: true },
    });
    return success(res, lead);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const updateStage = async (req, res) => {
  try {
    const lead = await prisma.lead.update({
      where: { id: req.params.id },
      data: { stage: req.body.stage },
      include: { customer: true },
    });
    return success(res, lead);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const score = async (req, res) => {
  try {
    const lead = await prisma.lead.update({
      where: { id: req.params.id },
      data: { score: req.body.score },
    });
    return success(res, lead);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, get, create, update, updateStage, score };
