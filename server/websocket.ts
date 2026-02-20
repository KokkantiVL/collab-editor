import { Server } from '@hocuspocus/server';
import { Database } from '@hocuspocus/extension-database';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const port = parseInt(process.env.WS_PORT || '1234', 10);

const server = Server.configure({
  port,
  name: 'collab-editor-ws',

  // Authentication: validate user access to document
  async onAuthenticate(data) {
    const { documentName, requestParameters } = data;
    const userId = requestParameters.get('userId');
    const userName = requestParameters.get('userName');
    const userColor = requestParameters.get('userColor');

    if (!userId || !userName) {
      throw new Error('Authentication required');
    }

    // Check if user has access to this document
    const doc = await prisma.document.findUnique({
      where: { id: documentName },
      include: { shares: true },
    });

    if (!doc) {
      throw new Error('Document not found');
    }

    const isOwner = doc.ownerId === userId;
    const share = doc.shares.find((s) => s.userId === userId);

    if (!isOwner && !share) {
      throw new Error('Access denied');
    }

    const role = isOwner ? 'OWNER' : share?.role || 'VIEWER';

    return {
      user: {
        id: userId,
        name: userName,
        color: userColor || '#3b82f6',
        role,
      },
    };
  },

  // Readonly check
  async onConnect(data) {
    const { documentName, requestParameters } = data;
    const userId = requestParameters.get('userId');

    if (!userId) return;

    const doc = await prisma.document.findUnique({
      where: { id: documentName },
      include: { shares: true },
    });

    if (!doc) return;

    const isOwner = doc.ownerId === userId;
    const share = doc.shares.find((s) => s.userId === userId);

    if (!isOwner && share?.role === 'VIEWER') {
      data.connection.readOnly = true;
    }
  },

  extensions: [
    new Database({
      // Load document from DB
      async fetch({ documentName }) {
        const doc = await prisma.document.findUnique({
          where: { id: documentName },
          select: { content: true },
        });

        if (doc?.content) {
          return doc.content;
        }

        return null;
      },

      // Save document to DB (autosave with debounce handled by Hocuspocus)
      async store({ documentName, state }) {
        await prisma.document.update({
          where: { id: documentName },
          data: {
            content: Buffer.from(state),
            updatedAt: new Date(),
          },
        });
      },
    }),
  ],
});

server.listen().then(() => {
  console.log(`🚀 WebSocket server running on ws://localhost:${port}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Shutting down WebSocket server...');
  await server.destroy();
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Shutting down WebSocket server...');
  await server.destroy();
  await prisma.$disconnect();
  process.exit(0);
});
