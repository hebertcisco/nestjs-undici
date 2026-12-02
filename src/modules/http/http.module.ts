import { randomUUID } from 'node:crypto';
import { DynamicModule, Module } from '@nestjs/common';

import {
  HTTP_MODULE_ID,
  HTTP_MODULE_OPTIONS,
  UNDICI_INSTANCE_TOKEN,
} from './constants/http.constants';
import {
  ConfigurableModuleClass,
  OPTIONS_TYPE,
} from './http.module-definition';
import { HttpService } from './services/http.service';

import type { HttpModuleAsyncOptions } from './interfaces/http-module.interface';
import type { HttpModuleOptions } from './types/http-module.type';

@Module({
  providers: [
    HttpService,
    {
      provide: UNDICI_INSTANCE_TOKEN,
      useFactory: (config: HttpModuleOptions): HttpModuleOptions => config,
      inject: [HTTP_MODULE_OPTIONS],
    },
    {
      provide: HTTP_MODULE_ID,
      useFactory: (): string => randomUUID(),
    },
  ],
  exports: [HttpService, HTTP_MODULE_OPTIONS, UNDICI_INSTANCE_TOKEN],
})
export class HttpModule extends ConfigurableModuleClass {
  static register(options: typeof OPTIONS_TYPE = {}): DynamicModule {
    return super.register(options);
  }

  static registerAsync(options: HttpModuleAsyncOptions): DynamicModule {
    const { extraProviders, ...asyncOptions } = options;
    const dynamicModule = super.registerAsync(
      asyncOptions as Parameters<typeof ConfigurableModuleClass.registerAsync>[0],
    );

    if (extraProviders?.length) {
      return {
        ...dynamicModule,
        providers: [...(dynamicModule.providers ?? []), ...extraProviders],
      };
    }

    return dynamicModule;
  }
}
