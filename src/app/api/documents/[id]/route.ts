import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

async function getDocAccess(docId: string, userId: string) {
  const doc = await prisma.document.findUnique({
    where: { id: docId },
    include: {
      owner: { select: { id: true, name: true, email: true, color: true } },
      shares: {
        include: { user: { select: { id: true, name: true, email: true, color: true } } },
      },
    },
  });

  if (!doc) return null;

  if (doc.ownerId === userId) return { ...doc, role: 'OWNER' as const };

  const share = doc.shares.find((s) => s.userId === userId);
  if (share) return { ...doc, role: share.role };

  return null;
}

// GET /api/documents/[id]
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const doc = await getDocAccess(params.id, user.userId);
    if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    return NextResponse.json({ document: doc });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/documents/[id] - update title
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const doc = await getDocAccess(params.id, user.userId);
    if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (doc.role === 'VIEWER') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { title } = await req.json();
    const updated = await prisma.document.update({
      where: { id: params.id },
      data: { title },
    });

    return NextResponse.json({ document: updated });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/documents/[id]
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const doc = await prisma.document.findUnique({ where: { id: params.id } });
    if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (doc.ownerId !== user.userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    await prisma.document.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
