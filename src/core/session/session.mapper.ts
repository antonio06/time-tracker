import * as model from './api/api-model';
import type { User } from '@/common/context';

export const mapUserModelToUserVm = (user: model.User): User => ({
  id: user.id,
  name: user.name,
});
