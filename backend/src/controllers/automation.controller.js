const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const workflows = await prisma.automationWorkflow.findMany({
      where: { workspaceId: req.workspace.id },
      orderBy: { createdAt: 'desc' },
    });
    return success(res, workflows);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const get = async (req, res) => {
  try {
    const workflow = await prisma.automationWorkflow.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
    });
    if (!workflow) return error(res, 'Not found', 404);
    return success(res, workflow);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const workflow = await prisma.automationWorkflow.create({
      data: { ...req.body, workspaceId: req.workspace.id },
    });
    return success(res, workflow, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const workflow = await prisma.automationWorkflow.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return success(res, workflow);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const remove = async (req, res) => {
  try {
    await prisma.automationWorkflow.delete({ where: { id: req.params.id } });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const toggle = async (req, res) => {
  try {
    const current = await prisma.automationWorkflow.findFirst({ where: { id: req.params.id } });
    const workflow = await prisma.automationWorkflow.update({
      where: { id: req.params.id },
      data: { isActive: !current.isActive },
    });
    return success(res, workflow);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, get, create, update, remove, toggle };
