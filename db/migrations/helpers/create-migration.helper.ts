import { exec } from 'child_process';
import { promisify } from 'util';

class CreateMigrationHelper {
  private execAsync = promisify(exec);

  private readonly defaultMigrationPath = './db/migrations';

  /**
   * Создаёт новый файл миграции через команду typeorm.
   * @param migrationName - Название миграции.
   * @returns Promise с результатом запуска команды.
   */
  private createMigration = async (migrationName: string): Promise<void> => {
    const migrationFullPath = `${this.defaultMigrationPath}/${migrationName}`;

    try {
      const { stdout, stderr } = await this.execAsync(`npm run migration:create ${migrationFullPath}`);
      console.log(stdout);
      if (stderr) {
        console.error('Error:', stderr);
      }
    } catch (error) {
      console.error('Failed to create migration:', error);
    }
  };

  /**
   * Запускает создание миграции с именем из аргументов.
   * @returns Promise с результатом создания миграции.
   */
  public run = (): Promise<void> => {
    const migrationName = process.argv[2];

    if (!migrationName) {
      console.error('Provide name for the migration.');
      process.exit(1);
    }

    return this.createMigration(migrationName);
  };
}

const helper = new CreateMigrationHelper();

helper.run();
