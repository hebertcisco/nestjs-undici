import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { lastValueFrom } from 'rxjs';
import type { Dispatcher, request as undiciRequest } from 'undici';

const requestMock = jest.fn<typeof undiciRequest>();

jest.unstable_mockModule('undici', () => ({
  request: requestMock,
}));

const { HttpService } = await import('../index');
const { HttpModule } = await import('../../../../index');

type ExampleResponse = {
  name: string;
  version?: string;
};

const createResponse = (
  statusCode = 200,
  payload: ExampleResponse = { name: 'undici', version: '8.0.0' },
) =>
  ({
    statusCode,
    statusText: statusCode === 200 ? 'OK' : 'Not Found',
    headers: {
      'content-type': 'application/json',
    },
    body: {
      json: jest.fn<() => Promise<ExampleResponse>>().mockResolvedValue(payload),
    },
    trailers: {},
    opaque: null,
    context: {},
  }) as unknown as Awaited<ReturnType<typeof undiciRequest>>;

describe('HttpService', () => {
  let service: InstanceType<typeof HttpService>;
  let baseURL: string;

  beforeAll(async (): Promise<void> => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule.register({})],
    }).compile();

    service = module.get(HttpService);
    baseURL = 'https://example.test/package.json';
  });

  beforeEach(() => {
    jest.clearAllMocks();
    requestMock.mockResolvedValue(createResponse());
  });

  describe('request', () => {
    it('should return an Observable with a ResponseData', async () => {
      await expect(lastValueFrom(service.request(baseURL))).resolves.toEqual(
        expect.objectContaining({
          statusCode: 200,
          body: expect.any(Object),
        }),
      );
    });

    it('should call undici request with configured module options and an AbortSignal', async () => {
      await lastValueFrom(
        service.request(baseURL, {
          method: 'GET',
        }),
      );

      expect(requestMock).toHaveBeenCalledWith(
        baseURL,
        expect.objectContaining({
          method: 'GET',
          signal: expect.any(AbortSignal),
        }),
      );
    });

    it('should return 404 status', async () => {
      requestMock.mockResolvedValueOnce(createResponse(404));

      const response = await lastValueFrom(
        service.request(`${baseURL}/missing`, {
          method: 'GET',
        }),
      );

      expect(response.statusCode).toBe(404);
    });

    it('should return parsed json payload from body', async () => {
      const response = await lastValueFrom(service.get(baseURL));
      const json = (await response.body.json()) as ExampleResponse;

      expect(json.name).toBe('undici');
      expect(json.version).toBe('8.0.0');
    });

    it('should emit request errors through the Observable', async () => {
      const error = new Error('network unavailable');
      requestMock.mockRejectedValueOnce(error);

      await expect(
        lastValueFrom(
          service.request(baseURL, {
            method: 'GET',
          }),
        ),
      ).rejects.toThrow(error);
    });

    it('should abort the underlying request when unsubscribed', () => {
      let capturedSignal: AbortSignal | undefined;
      requestMock.mockImplementationOnce(
        (_url, opts) =>
          new Promise(() => {
            capturedSignal = opts?.signal as AbortSignal | undefined;
          }),
      );

      const subscription = service.get(baseURL).subscribe();

      expect(capturedSignal).toBeInstanceOf(AbortSignal);
      expect(capturedSignal?.aborted).toBe(false);

      subscription.unsubscribe();

      expect(capturedSignal?.aborted).toBe(true);
    });

    it('should combine caller signal with internal abort signal', async () => {
      const callerController = new AbortController();
      let capturedSignal: AbortSignal | undefined;

      requestMock.mockImplementationOnce((_url, opts) => {
        capturedSignal = opts?.signal as AbortSignal | undefined;
        return Promise.resolve(createResponse());
      });

      await lastValueFrom(
        service.get(baseURL, { signal: callerController.signal }),
      );

      expect(capturedSignal).toBeInstanceOf(AbortSignal);
      callerController.abort();
      expect(capturedSignal?.aborted).toBe(true);
    });
  });

  describe('HTTP verb helpers', () => {
    it.each([
      ['get', 'GET'],
      ['post', 'POST'],
      ['put', 'PUT'],
      ['patch', 'PATCH'],
      ['delete', 'DELETE'],
      ['head', 'HEAD'],
    ] as const)('should send %s requests with method %s', async (fn, method) => {
      await lastValueFrom(service[fn](baseURL));

      expect(requestMock).toHaveBeenCalledWith(
        baseURL,
        expect.objectContaining({ method }),
      );
    });
  });

  describe('baseUrl and headers merging', () => {
    it('should resolve relative string URLs against baseUrl and strip module-only options', async () => {
      const configuredService = new HttpService({
        baseUrl: 'https://api.example.test/v1/',
        headers: {
          authorization: 'Bearer module-token',
          'x-module': '1',
        },
        closeDispatcherOnDestroy: false,
      });

      await lastValueFrom(
        configuredService.post('users', {
          headers: {
            'content-type': 'application/json',
            'x-module': 'override',
          },
          body: JSON.stringify({ name: 'Ada' }),
        }),
      );

      expect(requestMock).toHaveBeenCalledWith(
        'https://api.example.test/v1/users',
        expect.objectContaining({
          method: 'POST',
          headers: {
            authorization: 'Bearer module-token',
            'x-module': 'override',
            'content-type': 'application/json',
          },
          body: JSON.stringify({ name: 'Ada' }),
          signal: expect.any(AbortSignal),
        }),
      );

      const passedOptions = requestMock.mock.calls[0]?.[1] as Record<
        string,
        unknown
      >;
      expect(passedOptions.baseUrl).toBeUndefined();
      expect(passedOptions.closeDispatcherOnDestroy).toBeUndefined();
      expect(configuredService.undiciRef.headers).toEqual({
        authorization: 'Bearer module-token',
        'x-module': '1',
      });
    });

    it('should keep absolute URLs unchanged even when baseUrl is configured', async () => {
      const configuredService = new HttpService({
        baseUrl: 'https://api.example.test',
      });

      await lastValueFrom(configuredService.get('https://other.test/items'));

      expect(requestMock).toHaveBeenCalledWith(
        'https://other.test/items',
        expect.objectContaining({ method: 'GET' }),
      );
    });
  });

  describe('hooks', () => {
    it('should invoke onRequest and onResponse hooks', async () => {
      const onRequest = jest.fn(ctx => ({
        ...ctx,
        options: {
          ...ctx.options,
          headers: { 'x-hook': 'applied' },
        },
      }));
      const onResponse = jest.fn(res => res);

      const configuredService = new HttpService({
        hooks: {
          onRequest,
          onResponse,
        },
      });

      await lastValueFrom(configuredService.get(baseURL));

      expect(onRequest).toHaveBeenCalledTimes(1);
      expect(onResponse).toHaveBeenCalledTimes(1);
      expect(requestMock).toHaveBeenCalledWith(
        baseURL,
        expect.objectContaining({
          headers: { 'x-hook': 'applied' },
        }),
      );
    });

    it('should invoke onError hook when request fails', async () => {
      const error = new Error('boom');
      const onError = jest.fn();
      requestMock.mockRejectedValueOnce(error);

      const configuredService = new HttpService({
        hooks: { onError },
      });

      await expect(
        lastValueFrom(configuredService.get(baseURL)),
      ).rejects.toThrow(error);
      expect(onError).toHaveBeenCalledWith(error, expect.any(Object));
    });
  });

  describe('dispatcher and lifecycle', () => {
    it('should expose undici options through undiciRef and update dispatcher', () => {
      const dispatcherMock = { close: jest.fn() } as unknown as Dispatcher;
      const configuredService = new HttpService({});

      expect(configuredService.undiciRef).toEqual({});
      configuredService.setGlobalDispatcher(dispatcherMock);
      expect(configuredService.undiciRef.dispatcher).toBe(dispatcherMock);
    });

    it('should close dispatcher onModuleDestroy when closeDispatcherOnDestroy is true', async () => {
      const close = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
      const dispatcherMock = { close } as unknown as Dispatcher;

      const module: TestingModule = await Test.createTestingModule({
        imports: [
          HttpModule.register({
            dispatcher: dispatcherMock,
            closeDispatcherOnDestroy: true,
          }),
        ],
      }).compile();

      await module.close();

      expect(close).toHaveBeenCalledTimes(1);
    });

    it('should not close dispatcher onModuleDestroy by default', async () => {
      const close = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
      const dispatcherMock = { close } as unknown as Dispatcher;

      const module: TestingModule = await Test.createTestingModule({
        imports: [
          HttpModule.register({
            dispatcher: dispatcherMock,
          }),
        ],
      }).compile();

      await module.close();

      expect(close).not.toHaveBeenCalled();
    });
  });
});
