import { Member, User } from '../types';

const isDistrictScopedRole = (role: User['role']): boolean =>
  role === 'District Officer' || role === 'Coordinator' || role === 'Mobilizer';

export const canViewMemberMedia = (user: User | null, member: Member): boolean => {
  if (!user || !user.permissions.includes('view_members')) return false;
  return !isDistrictScopedRole(user.role) || user.district === member.district;
};

export const canManageMemberMedia = (user: User | null, member: Member): boolean => {
  if (!user) return false;
  const canManage =
    user.permissions.includes('manage_members') || user.permissions.includes('register_members');
  if (!canManage) return false;
  return !isDistrictScopedRole(user.role) || user.district === member.district;
};
