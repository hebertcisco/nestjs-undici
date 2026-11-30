import type { UrlObject } from 'node:url';
import type { Dispatcher } from 'undici';

export type UndiciResponseDataType = Promise<Dispatcher.ResponseData>;

export type UndiciURLType = string | URL | UrlObject;

export type UndiciRequestOptions = {
  dispatcher?: Dispatcher;
  signal?: AbortSignal;
} & Omit<
  Dispatcher.RequestOptions,
  'origin' | 'path' | 'method' | 'signal'
> &
  Partial<Pick<Dispatcher.RequestOptions, 'method'>>;

export type UndiciRequestOptionsType = UndiciRequestOptions;

export interface HttpRequestContext {
  url: UndiciURLType;
  options: UndiciRequestOptions;
}

export interface HttpRequestHooks {
  onRequest?: (
    context: HttpRequestContext,
  ) =>
    | HttpRequestContext
    | Promise<HttpRequestContext>
    | void
    | Promise<void>;
  onResponse?: (
    response: Dispatcher.ResponseData,
    context: HttpRequestContext,
  ) =>
    | Dispatcher.ResponseData
    | Promise<Dispatcher.ResponseData>
    | void
    | Promise<void>;
  onError?: (
    error: unknown,
    context: HttpRequestContext,
  ) => void | Promise<void>;
}

export type HttpModuleOptions = UndiciRequestOptions & {
  /** Base URL used to resolve relative string paths passed to HttpService methods. */
  baseUrl?: string | URL;
  /** Lifecycle hooks invoked around each Undici request. */
  hooks?: HttpRequestHooks;
  /** Close the configured dispatcher during NestJS OnModuleDestroy lifecycle hook. */
  closeDispatcherOnDestroy?: boolean;
};

export interface HttpModuleExtraOptions {
  /** Registers HttpModule as a global NestJS module when true. */
  isGlobal?: boolean;
}

export type UndiciRequestArgsType = {
  url: UndiciURLType;
  options?: UndiciRequestOptions;
};

export type UndiciRequestType = (
  args: UndiciRequestArgsType,
) => UndiciResponseDataType;
