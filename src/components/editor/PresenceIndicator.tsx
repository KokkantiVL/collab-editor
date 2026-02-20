'use client';

import type { User } from '@/types';

interface PresenceUser {
  name: string;
  color: string;
  id: string;
}

interface Props {
  users: PresenceUser[];
  currentUser: User;
}

export default function PresenceIndicator({ users, currentUser }: Props) {
  const allUsers = [
    { name: currentUser.name, color: currentUser.color, id: currentUser.id, isSelf: true },
    ...users.map((u) => ({ ...u, isSelf: false })),
  ];

  // Deduplicate by id
  const unique = allUsers.filter(
    (u, i, arr) => arr.findIndex((a) => a.id === u.id) === i
  );

  return (
    <div className="flex items-center gap-1">
      <div className="flex -space-x-2">
        {unique.slice(0, 6).map((u) => (
          <div
            key={u.id}
            className="w-7 h-7 rounded-full border-2 border-white flex items-center justify-center text-xs text-white font-medium shadow-sm relative group"
            style={{ backgroundColor: u.color }}
          >
            {u.name[0].toUpperCase()}
            {/* Tooltip */}
            <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition z-50">
              {u.name}
              {'isSelf' in u && u.isSelf ? ' (you)' : ''}
            </div>
          </div>
        ))}
      </div>
      {unique.length > 6 && (
        <span className="text-xs text-gray-400 ml-1">+{unique.length - 6}</span>
      )}
    </div>
  );
}
