import type {
  InjectionToken,
  ModuleMetadata,
  OptionalFactoryDependency,
  Provider,
  Type,
} from '@nestjs/common';
import type {
  HttpModuleExtraOptions,
  HttpModuleOptions,
} from '../types/http-module.type';

export interface HttpModuleOptionsFactory {
  createHttpOptions(): Promise<HttpModuleOptions> | HttpModuleOptions;
}

export interface BodyMixin {
  readonly body?: never;
  readonly bodyUsed: boolean;
  arrayBuffer(): Promise<ArrayBuffer>;
  blob(): Promise<Blob>;
  formData(): Promise<never>;
  json(): Promise<unknown>;
  text(): Promise<string>;
}

export interface HttpModuleAsyncOptions
  extends Pick<ModuleMetadata, 'imports'>,
    HttpModuleExtraOptions {
  useExisting?: Type<HttpModuleOptionsFactory>;
  useClass?: Type<HttpModuleOptionsFactory>;
  useFactory?: (
    ...args: unknown[]
  ) => Promise<HttpModuleOptions> | HttpModuleOptions;
  inject?: Array<InjectionToken | OptionalFactoryDependency>;
  extraProviders?: Provider[];
}
