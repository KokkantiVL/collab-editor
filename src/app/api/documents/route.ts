import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

// GET /api/documents - list user's documents
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const owned = await prisma.document.findMany({
      where: { ownerId: user.userId },
      include: {
        owner: { select: { id: true, name: true, email: true, color: true } },
        shares: {
          include: { user: { select: { id: true, name: true, email: true, color: true } } },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const shared = await prisma.document.findMany({
      where: {
        shares: { some: { userId: user.userId } },
      },
      include: {
        owner: { select: { id: true, name: true, email: true, color: true } },
        shares: {
          include: { user: { select: { id: true, name: true, email: true, color: true } } },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const ownedWithRole = owned.map((d) => ({ ...d, role: 'OWNER' as const }));
    const sharedWithRole = shared.map((d) => {
      const share = d.shares.find((s) => s.userId === user.userId);
      return { ...d, role: share?.role || ('VIEWER' as const) };
    });

    return NextResponse.json({ documents: [...ownedWithRole, ...sharedWithRole] });
  } catch (error) {
    console.error('Error fetching documents:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/documents - create new document
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { title } = await req.json().catch(() => ({ title: 'Untitled Document' }));

    const doc = await prisma.document.create({
      data: {
        title: title || 'Untitled Document',
        ownerId: user.userId,
      },
      include: {
        owner: { select: { id: true, name: true, email: true, color: true } },
      },
    });

    return NextResponse.json({ document: { ...doc, role: 'OWNER' } }, { status: 201 });
  } catch (error) {
    console.error('Error creating document:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
