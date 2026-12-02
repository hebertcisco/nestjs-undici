import type { Provider, Type } from '@nestjs/common';

import {
  BodyMixin,
  HttpModuleAsyncOptions,
  HttpModuleOptionsFactory,
} from '../http-module.interface';
import { HttpModuleOptionsFactoryImplMock } from '../../../../shared/mocks/createHttpOptions.mock';

import type { HttpModuleOptions } from '../../types';

describe('http-module.interface', () => {
  describe('HttpModuleOptionsFactory', () => {
    let httpModuleOptionsFactory: HttpModuleOptionsFactory;
    let createHttpOptions: HttpModuleOptions;

    beforeEach(async () => {
      httpModuleOptionsFactory = new HttpModuleOptionsFactoryImplMock();
      createHttpOptions = await httpModuleOptionsFactory.createHttpOptions();
    });

    it('should be defined', () => {
      expect(httpModuleOptionsFactory).toBeDefined();
    });

    it('should define headers', () => {
      expect(createHttpOptions.headers).toBeDefined();
    });
  });

  describe('BodyMixin', () => {
    class BodyMixinImpl implements BodyMixin {
      readonly bodyUsed = false;
      arrayBuffer(): Promise<ArrayBuffer> {
        throw new Error('Method not implemented.');
      }
      blob(): Promise<Blob> {
        throw new Error('Method not implemented.');
      }
      formData(): Promise<never> {
        throw new Error('Method not implemented.');
      }
      json(): Promise<unknown> {
        throw new Error('Method not implemented.');
      }
      text(): Promise<string> {
        throw new Error('Method not implemented.');
      }
    }

    it('should be defined', () => {
      expect(BodyMixinImpl).toBeDefined();
    });
  });

  describe('HttpModuleAsyncOptions', () => {
    class HttpModuleAsyncOptionsImpl implements HttpModuleAsyncOptions {
      useExisting?: Type<HttpModuleOptionsFactory>;
      useClass?: Type<HttpModuleOptionsFactory>;
      useFactory?: (
        ...args: unknown[]
      ) => Promise<HttpModuleOptions> | HttpModuleOptions;
      inject?: any[];
      extraProviders?: Provider[];
      isGlobal?: boolean;
    }

    it('should be defined', () => {
      expect(HttpModuleAsyncOptionsImpl).toBeDefined();
    });
  });
});
