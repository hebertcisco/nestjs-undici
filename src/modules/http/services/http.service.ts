import { Inject, Injectable, OnModuleDestroy, Optional } from '@nestjs/common';
import { Observable } from 'rxjs';
import { request } from 'undici';

import { UNDICI_INSTANCE_TOKEN } from '../constants/http.constants';

import type { Dispatcher } from 'undici';
import type {
  HttpModuleOptions,
  HttpRequestContext,
  UndiciRequestOptions,
  UndiciURLType,
} from '../types/http-module.type';

const ABSOLUTE_URL_REGEX = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;

function isPlainHeadersRecord(
  headers: UndiciRequestOptions['headers'],
): headers is Record<string, string | string[] | undefined> {
  return (
    typeof headers === 'object' &&
    headers !== null &&
    !Array.isArray(headers) &&
    !(headers instanceof Headers) &&
    !(Symbol.iterator in headers)
  );
}

@Injectable()
export class HttpService implements OnModuleDestroy {
  public constructor(
    @Optional()
    @Inject(UNDICI_INSTANCE_TOKEN)
    protected readonly options: HttpModuleOptions = {},
  ) {}

  public setGlobalDispatcher(dispatcher: Dispatcher): void {
    this.options.dispatcher = dispatcher;
  }

  public get undiciRef(): HttpModuleOptions {
    return this.options;
  }

  public async onModuleDestroy(): Promise<void> {
    if (
      this.options.closeDispatcherOnDestroy &&
      this.options.dispatcher &&
      typeof this.options.dispatcher.close === 'function'
    ) {
      await this.options.dispatcher.close();
    }
  }

  public request(
    url: UndiciURLType,
    options?: UndiciRequestOptions,
  ): Observable<Dispatcher.ResponseData> {
    return new Observable<Dispatcher.ResponseData>(subscriber => {
      const abortController = new AbortController();
      const resolvedUrl = this.resolveUrl(url);
      const mergedOptions = this.buildRequestOptions(
        options,
        abortController.signal,
      );
      const hooks = this.options.hooks;

      const execute = async (): Promise<void> => {
        let context: HttpRequestContext = {
          url: resolvedUrl,
          options: mergedOptions,
        };

        try {
          if (hooks?.onRequest) {
            const modified = await hooks.onRequest(context);
            if (modified) {
              context = modified;
            }
          }

          let response = await request(context.url, context.options);

          if (hooks?.onResponse) {
            const modifiedResponse = await hooks.onResponse(response, context);
            if (modifiedResponse) {
              response = modifiedResponse;
            }
          }

          if (!subscriber.closed) {
            subscriber.next(response);
            subscriber.complete();
          }
        } catch (error) {
          if (abortController.signal.aborted && subscriber.closed) {
            return;
          }

          if (hooks?.onError) {
            await hooks.onError(error, context);
          }

          if (!subscriber.closed) {
            subscriber.error(error);
          }
        }
      };

      void execute();

      return () => {
        abortController.abort();
      };
    });
  }

  public get(
    url: UndiciURLType,
    options?: Omit<UndiciRequestOptions, 'method'>,
  ): Observable<Dispatcher.ResponseData> {
    return this.request(url, { ...options, method: 'GET' });
  }

  public post(
    url: UndiciURLType,
    options?: Omit<UndiciRequestOptions, 'method'>,
  ): Observable<Dispatcher.ResponseData> {
    return this.request(url, { ...options, method: 'POST' });
  }

  public put(
    url: UndiciURLType,
    options?: Omit<UndiciRequestOptions, 'method'>,
  ): Observable<Dispatcher.ResponseData> {
    return this.request(url, { ...options, method: 'PUT' });
  }

  public patch(
    url: UndiciURLType,
    options?: Omit<UndiciRequestOptions, 'method'>,
  ): Observable<Dispatcher.ResponseData> {
    return this.request(url, { ...options, method: 'PATCH' });
  }

  public delete(
    url: UndiciURLType,
    options?: Omit<UndiciRequestOptions, 'method'>,
  ): Observable<Dispatcher.ResponseData> {
    return this.request(url, { ...options, method: 'DELETE' });
  }

  public head(
    url: UndiciURLType,
    options?: Omit<UndiciRequestOptions, 'method'>,
  ): Observable<Dispatcher.ResponseData> {
    return this.request(url, { ...options, method: 'HEAD' });
  }

  private resolveUrl(url: UndiciURLType): UndiciURLType {
    if (
      typeof url === 'string' &&
      this.options.baseUrl &&
      !ABSOLUTE_URL_REGEX.test(url)
    ) {
      return new URL(url, this.options.baseUrl).toString();
    }
    return url;
  }

  private buildRequestOptions(
    requestOptions: UndiciRequestOptions | undefined,
    internalSignal: AbortSignal,
  ): UndiciRequestOptions {
    const {
      baseUrl: _baseUrl,
      hooks: _hooks,
      closeDispatcherOnDestroy: _closeDispatcherOnDestroy,
      headers: moduleHeaders,
      signal: moduleSignal,
      ...restModuleOptions
    } = this.options;

    const {
      headers: reqHeaders,
      signal: reqSignal,
      ...restRequestOptions
    } = requestOptions ?? {};

    const mergedHeaders = this.mergeHeaders(moduleHeaders, reqHeaders);
    const callerSignal = reqSignal ?? moduleSignal;
    const signal = callerSignal
      ? AbortSignal.any([internalSignal, callerSignal])
      : internalSignal;

    return {
      ...restModuleOptions,
      ...restRequestOptions,
      ...(mergedHeaders !== undefined ? { headers: mergedHeaders } : {}),
      signal,
    };
  }

  private mergeHeaders(
    baseHeaders: UndiciRequestOptions['headers'],
    requestHeaders: UndiciRequestOptions['headers'],
  ): UndiciRequestOptions['headers'] {
    if (
      isPlainHeadersRecord(baseHeaders) &&
      isPlainHeadersRecord(requestHeaders)
    ) {
      return {
        ...baseHeaders,
        ...requestHeaders,
      };
    }

    return requestHeaders ?? baseHeaders;
  }
}
