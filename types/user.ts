export type Role = 'creator' | 'freelancer' | 'investor' | 'supporter';
export interface Profile { id: string; name: string; handle: string; did: string; avatarUrl?: string; skills: string[]; experience: string; interests: string[]; role: Role; }
export interface Persona extends Profile { email: string; }
