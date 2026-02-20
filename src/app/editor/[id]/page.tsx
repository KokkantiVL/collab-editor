'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/hooks/useAuth';
import CollaborativeEditor from '@/components/editor/CollaborativeEditor';
import { Loader2 } from 'lucide-react';
import type { Document, Role } from '@/types';

export default function EditorPage() {
  const router = useRouter();
  const params = useParams();
  const docId = params.id as string;
  const { user, loading: authLoading, fetchUser } = useAuthStore();
  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user && docId) {
      loadDocument();
    }
  }, [authLoading, user, docId]);

  const loadDocument = async () => {
    try {
      const res = await fetch(`/api/documents/${docId}`);
      if (!res.ok) {
        setError('Document not found or access denied');
        return;
      }
      const data = await res.json();
      setDoc(data.document);
    } catch {
      setError('Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading editor...</p>
        </div>
      </div>
    );
  }

  if (error || !doc || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error || 'Something went wrong'}</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <CollaborativeEditor
      documentId={doc.id}
      initialTitle={doc.title}
      role={(doc.role || 'VIEWER') as Role}
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        color: user.color,
      }}
    />
  );
}
