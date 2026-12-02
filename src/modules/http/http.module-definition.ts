import { ConfigurableModuleBuilder } from '@nestjs/common';

import { HTTP_MODULE_OPTIONS } from './constants/http.constants';
import type {
  HttpModuleExtraOptions,
  HttpModuleOptions,
} from './types/http-module.type';

export const {
  ConfigurableModuleClass,
  MODULE_OPTIONS_TOKEN,
  OPTIONS_TYPE,
  ASYNC_OPTIONS_TYPE,
} = new ConfigurableModuleBuilder<HttpModuleOptions>({
  moduleName: 'Http',
  optionsInjectionToken: HTTP_MODULE_OPTIONS,
})
  .setExtras<HttpModuleExtraOptions>(
    { isGlobal: false },
    (definition, extras) => ({
      ...definition,
      global: extras.isGlobal,
    }),
  )
  .setFactoryMethodName('createHttpOptions')
  .build();
