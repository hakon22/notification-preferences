import { Singleton } from 'typescript-ioc';

import { UserEntity } from '@/db/entities/user.entity';
import { BaseService } from '@/services/app/base.service';
import type { CreateUserRequestInterface } from '@/types/preferences/interfaces/create-user-request.interface';
import type { CreateUserResponseInterface } from '@/types/preferences/interfaces/create-user-response.interface';

@Singleton
export class UsersService extends BaseService {
  private readonly TAG = 'UsersService';

  /**
   * Создаёт нового пользователя с авто-сгенерированным идентификатором.
   * @param createUserRequest - Параметры создания пользователя.
   * @returns Созданный пользователь.
   */
  public createUser = async (createUserRequest: CreateUserRequestInterface): Promise<CreateUserResponseInterface> => {
    const manager = this.databaseService.getManager();
    const userRepository = manager.getRepository(UserEntity);

    const createdUserEntity = userRepository.create({
      timezone: createUserRequest.timezone ?? 'UTC',
    });
    const savedUserEntity = await userRepository.save(createdUserEntity);

    this.loggerService.info(this.TAG, 'User created', {
      userId: savedUserEntity.id,
      timezone: savedUserEntity.timezone,
    });

    return {
      id: savedUserEntity.id,
      timezone: savedUserEntity.timezone,
    };
  };
}
