import { Injectable, Module } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import {
  HTTP_MODULE_OPTIONS,
  UNDICI_INSTANCE_TOKEN,
} from '../constants/http.constants';
import {
  InjectHttpOptions,
  InjectUndici,
} from '../decorators/inject-http-options.decorator';
import { HttpModule } from '../http.module';
import { HttpService } from '../services/http.service';

import type { HttpModuleOptionsFactory } from '../interfaces';
import type { HttpModuleOptions } from '../types';

class ClassOptionsFactory implements HttpModuleOptionsFactory {
  createHttpOptions(): HttpModuleOptions {
    return {
      headers: {
        'x-source': 'class',
      },
    };
  }
}

class ExistingOptionsFactory implements HttpModuleOptionsFactory {
  createHttpOptions(): HttpModuleOptions {
    return {
      headers: {
        'x-source': 'existing',
      },
    };
  }
}

@Module({
  providers: [ExistingOptionsFactory],
  exports: [ExistingOptionsFactory],
})
class ExistingOptionsModule {}

@Injectable()
class ConsumerService {
  constructor(
    public readonly httpService: HttpService,
    @InjectHttpOptions() public readonly httpOptions: HttpModuleOptions,
    @InjectUndici() public readonly undiciOptions: HttpModuleOptions,
  ) {}
}

@Module({
  providers: [ConsumerService],
  exports: [ConsumerService],
})
class FeatureModule {}

describe('HttpModule', () => {
  it('should register with default empty options', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule.register()],
    }).compile();

    const service = module.get<HttpService>(HttpService);
    expect(service.undiciRef).toEqual({});
  });

  it('should register static module options', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HttpModule.register({
          headers: {
            'x-source': 'static',
          },
        }),
      ],
    }).compile();

    const service = module.get<HttpService>(HttpService);

    expect(service.undiciRef).toEqual({
      headers: {
        'x-source': 'static',
      },
    });
    expect(module.get(HTTP_MODULE_OPTIONS)).toEqual({
      headers: {
        'x-source': 'static',
      },
    });
    expect(module.get(UNDICI_INSTANCE_TOKEN)).toEqual({
      headers: {
        'x-source': 'static',
      },
    });
  });

  it('should register as global module and support custom decorators', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HttpModule.register({
          isGlobal: true,
          baseUrl: 'https://api.example.test',
          headers: {
            'x-global': 'true',
          },
        }),
        FeatureModule,
      ],
    }).compile();

    const consumer = module.get<ConsumerService>(ConsumerService);

    expect(consumer.httpService).toBeInstanceOf(HttpService);
    expect(consumer.httpOptions).toEqual({
      baseUrl: 'https://api.example.test',
      headers: {
        'x-global': 'true',
      },
    });
    expect(consumer.undiciOptions).toEqual(consumer.httpOptions);
  });

  it('should register async module options with useFactory', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HttpModule.registerAsync({
          isGlobal: true,
          useFactory: () => ({
            headers: {
              'x-source': 'factory',
            },
          }),
        }),
        FeatureModule,
      ],
    }).compile();

    const consumer = module.get<ConsumerService>(ConsumerService);

    expect(consumer.httpService.undiciRef).toEqual({
      headers: {
        'x-source': 'factory',
      },
    });
  });

  it('should register async module options with useClass and extraProviders', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HttpModule.registerAsync({
          useClass: ClassOptionsFactory,
          extraProviders: [
            {
              provide: 'EXTRA_PROVIDER',
              useValue: 'extra',
            },
          ],
        }),
      ],
    }).compile();

    const service = module.get<HttpService>(HttpService);

    expect(service.undiciRef).toEqual({
      headers: {
        'x-source': 'class',
      },
    });
    expect(module.get('EXTRA_PROVIDER')).toBe('extra');
  });

  it('should register async module options with useExisting', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HttpModule.registerAsync({
          imports: [ExistingOptionsModule],
          useExisting: ExistingOptionsFactory,
        }),
      ],
    }).compile();

    const service = module.get<HttpService>(HttpService);

    expect(service.undiciRef).toEqual({
      headers: {
        'x-source': 'existing',
      },
    });
  });
});
