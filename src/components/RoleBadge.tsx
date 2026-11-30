import { Badge, type BadgeProps } from '@mantine/core';

import type { Role } from '../api/types';
import { ROLE_COLOR, ROLE_LABEL } from '../auth/roles';

export function RoleBadge({ role, ...props }: { role: Role } & BadgeProps) {
  return (
    <Badge color={ROLE_COLOR[role]} variant="light" {...props}>
      {ROLE_LABEL[role]}
    </Badge>
  );
}
