export type Role = 'OWNER' | 'EDITOR' | 'VIEWER';

export interface User {
  id: string;
  email: string;
  name: string;
  color: string;
}

export interface Document {
  id: string;
  title: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  owner?: User;
  shares?: DocumentShare[];
  role?: Role;
}

export interface DocumentShare {
  id: string;
  documentId: string;
  userId: string;
  role: Role;
  user?: User;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  userId: string;
  title: string;
  createdAt: string;
  user?: User;
}
