import type { HttpModuleOptions } from '../../modules/http/types/http-module.type';
import type { HttpModuleOptionsFactory } from '../../modules/http/interfaces/http-module.interface';

export class HttpModuleOptionsFactoryImplMock
  implements HttpModuleOptionsFactory
{
  createHttpOptions(): HttpModuleOptions {
    return {
      baseUrl: 'http://localhost:3000',
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
    };
  }
}
