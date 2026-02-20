'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Highlight from '@tiptap/extension-highlight';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import EditorToolbar from './EditorToolbar';
import PresenceIndicator from './PresenceIndicator';
import {
  ArrowLeft,
  Cloud,
  CloudOff,
  Loader2,
  Check,
  WifiOff,
} from 'lucide-react';
import type { Role, User } from '@/types';

interface Props {
  documentId: string;
  initialTitle: string;
  role: Role;
  user: User;
}

export default function CollaborativeEditor({ documentId, initialTitle, role, user }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [connectedUsers, setConnectedUsers] = useState<any[]>([]);

  // Initialize Yjs document and WebSocket provider
  const ydoc = useMemo(() => new Y.Doc(), []);

  const wsProvider = useMemo(() => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:1234';
    const provider = new WebsocketProvider(wsUrl, documentId, ydoc, {
      connect: true,
      params: {
        userId: user.id,
        userName: user.name,
        userColor: user.color,
      },
    });
    return provider;
  }, [documentId, ydoc, user]);

  // Track connection status
  useEffect(() => {
    const onStatus = ({ status: s }: { status: string }) => {
      setStatus(s === 'connected' ? 'connected' : s === 'connecting' ? 'connecting' : 'disconnected');
    };

    wsProvider.on('status', onStatus);

    return () => {
      wsProvider.off('status', onStatus);
    };
  }, [wsProvider]);

  // Track connected users via awareness
  useEffect(() => {
    const awareness = wsProvider.awareness;

    awareness.setLocalStateField('user', {
      name: user.name,
      color: user.color,
      id: user.id,
    });

    const onChange = () => {
      const states = Array.from(awareness.getStates().values());
      const users = states
        .map((state: any) => state.user)
        .filter((u: any) => u && u.id !== user.id);
      setConnectedUsers(users);
    };

    awareness.on('change', onChange);
    onChange();

    return () => {
      awareness.off('change', onChange);
    };
  }, [wsProvider, user]);

  // Cleanup
  useEffect(() => {
    return () => {
      wsProvider.disconnect();
      ydoc.destroy();
    };
  }, [wsProvider, ydoc]);

  const isReadonly = role === 'VIEWER';

  const editor = useEditor({
    editable: !isReadonly,
    extensions: [
      StarterKit.configure({
        history: false, // Yjs handles undo/redo
      }),
      Collaboration.configure({
        document: ydoc,
      }),
      CollaborationCursor.configure({
        provider: wsProvider,
        user: {
          name: user.name,
          color: user.color,
        },
      }),
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({
        placeholder: 'Start writing...',
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: 'text-blue-600 underline cursor-pointer' },
      }),
      Image,
      TextStyle,
      Color,
    ],
    editorProps: {
      attributes: {
        class: 'tiptap prose prose-lg focus:outline-none',
      },
    },
  });

  // Autosave title
  const saveTitle = useCallback(async (newTitle: string) => {
    try {
      await fetch(`/api/documents/${documentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });
    } catch (err) {
      console.error('Failed to save title', err);
    }
  }, [documentId]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (title !== initialTitle && !isReadonly) {
        saveTitle(title);
      }
    }, 1000);
    return () => clearTimeout(timeout);
  }, [title, initialTitle, isReadonly, saveTitle]);

  // Autosave indicator
  useEffect(() => {
    if (!editor) return;

    const onUpdate = () => {
      setSaving(true);
      setTimeout(() => {
        setSaving(false);
        setLastSaved(new Date());
      }, 1500);
    };

    editor.on('update', onUpdate);
    return () => {
      editor.off('update', onUpdate);
    };
  }, [editor]);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-20">
        <div className="flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => router.push('/dashboard')}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isReadonly}
              className="text-lg font-semibold text-gray-900 bg-transparent border-none outline-none focus:ring-0 p-0 min-w-0 disabled:text-gray-600"
              placeholder="Untitled Document"
            />
            {isReadonly && (
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                View only
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Save status */}
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : lastSaved ? (
                <>
                  <Check className="w-3.5 h-3.5 text-green-500" />
                  <span>Saved</span>
                </>
              ) : null}
            </div>

            {/* Connection status */}
            <div className="flex items-center gap-1.5">
              {status === 'connected' ? (
                <Cloud className="w-4 h-4 text-green-500" />
              ) : status === 'connecting' ? (
                <Loader2 className="w-4 h-4 animate-spin text-yellow-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-500" />
              )}
            </div>

            {/* Presence */}
            <PresenceIndicator users={connectedUsers} currentUser={user} />
          </div>
        </div>

        {/* Toolbar */}
        {editor && !isReadonly && <EditorToolbar editor={editor} />}
      </header>

      {/* Editor */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto py-8 px-4">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
