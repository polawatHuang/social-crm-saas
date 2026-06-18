const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create demo organization
  const org = await prisma.organization.upsert({
    where: { slug: 'demo-org' },
    update: {},
    create: {
      name: 'Demo Organization',
      slug: 'demo-org',
      plan: 'PROFESSIONAL',
      billingEmail: 'admin@demo.com',
    },
  });

  // Create demo workspace
  const workspace = await prisma.workspace.upsert({
    where: { orgId_slug: { orgId: org.id, slug: 'main' } },
    update: {},
    create: {
      orgId: org.id,
      name: 'Main Workspace',
      slug: 'main',
      timezone: 'Asia/Bangkok',
    },
  });

  // Create admin user
  const passwordHash = await bcrypt.hash('Admin1234!', 12);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      orgId: org.id,
      email: 'admin@demo.com',
      passwordHash,
      name: 'Admin User',
    },
  });

  // Add admin as OWNER
  await prisma.workspaceMember.upsert({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: adminUser.id } },
    update: {},
    create: {
      workspaceId: workspace.id,
      userId: adminUser.id,
      role: 'OWNER',
    },
  });

  // Create subscription
  await prisma.subscription.upsert({
    where: { id: `${org.id}-sub` },
    update: {},
    create: {
      id: `${org.id}-sub`,
      orgId: org.id,
      plan: 'PROFESSIONAL',
      status: 'ACTIVE',
      seats: 20,
    },
  });

  // Create demo social channels
  const channels = [
    { platform: 'FACEBOOK_PAGE', name: 'Demo Facebook Page' },
    { platform: 'INSTAGRAM', name: 'Demo Instagram' },
    { platform: 'LINE_OA', name: 'Demo LINE OA' },
    { platform: 'SHOPEE', name: 'Demo Shopee Store' },
    { platform: 'LAZADA', name: 'Demo Lazada Store' },
  ];

  for (const ch of channels) {
    await prisma.socialChannel.create({
      data: { workspaceId: workspace.id, ...ch, isActive: true },
    }).catch(() => {}); // ignore if already exists
  }

  // Create demo customers
  const demoCustomers = [
    { name: 'สมชาย ใจดี', phone: '0812345678', email: 'somchai@email.com' },
    { name: 'สมหญิง รักสวย', phone: '0823456789', email: 'somying@email.com' },
    { name: 'John Smith', phone: '0834567890', email: 'john@email.com' },
    { name: 'Marie Chen', phone: '0845678901', email: 'marie@email.com' },
    { name: 'วิภา สุขใจ', phone: '0856789012', email: 'wipa@email.com' },
  ];

  for (const c of demoCustomers) {
    await prisma.customer.create({
      data: { workspaceId: workspace.id, ...c, lastActivityAt: new Date() },
    }).catch(() => {});
  }

  // Create demo saved replies
  const savedReplies = [
    { title: 'Greeting', content: 'สวัสดีครับ/ค่ะ ยินดีต้อนรับสู่บริการของเรา มีอะไรให้ช่วยเหลือได้บ้างครับ/ค่ะ?', shortcut: '/hi' },
    { title: 'Thank You', content: 'ขอบคุณมากครับ/ค่ะ หากมีข้อสงสัยเพิ่มเติม สามารถติดต่อกลับมาได้เลยนะครับ/ค่ะ', shortcut: '/ty' },
    { title: 'Checking Order', content: 'กรุณารอสักครู่นะครับ/ค่ะ ขอตรวจสอบข้อมูลออเดอร์ให้ก่อนครับ/ค่ะ', shortcut: '/check' },
  ];

  for (const r of savedReplies) {
    await prisma.savedReply.create({
      data: { workspaceId: workspace.id, ...r },
    }).catch(() => {});
  }

  // Create KB articles
  await prisma.knowledgeBase.create({
    data: {
      workspaceId: workspace.id,
      title: 'วิธีการสั่งซื้อสินค้า',
      type: 'FAQ',
      content: 'ลูกค้าสามารถสั่งซื้อสินค้าได้ผ่านช่องทาง Facebook, Instagram, LINE OA, Shopee และ Lazada โดยทีมงานจะติดต่อกลับภายใน 15 นาที',
      tags: ['order', 'purchase', 'how-to'],
    },
  }).catch(() => {});

  console.log('Seed completed!');
  console.log('Admin login: admin@demo.com / Admin1234!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
