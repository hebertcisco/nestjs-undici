import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { lastValueFrom } from 'rxjs';
import type { request as undiciRequest } from 'undici';

const requestMock = jest.fn<typeof undiciRequest>();

jest.unstable_mockModule('undici', () => ({
  request: requestMock,
}));

const { HttpModule, HttpService } = await import('../../src');

describe('HttpService (e2e)', () => {
  let moduleRef: TestingModule;
  let service: InstanceType<typeof HttpService>;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        HttpModule.register({
          isGlobal: true,
          baseUrl: 'https://example.test',
          headers: {
            'x-client': 'nestjs-undici',
          },
        }),
      ],
    }).compile();

    service = moduleRef.get(HttpService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    requestMock.mockResolvedValue({
      statusCode: 200,
      statusText: 'OK',
      headers: {
        'content-type': 'application/json',
      },
      body: {
        json: jest.fn<() => Promise<{ name: string; version: string }>>().mockResolvedValue({
          name: 'undici',
          version: '8.0.0',
        }),
      },
      trailers: {},
      opaque: null,
      context: {},
    } as unknown as Awaited<ReturnType<typeof undiciRequest>>);
  });

  it('GET via baseUrl and merged headers', async () => {
    const response = await lastValueFrom(service.get('/package.json'));

    expect(response.statusCode).toBe(200);
    expect(requestMock).toHaveBeenCalledWith(
      'https://example.test/package.json',
      expect.objectContaining({
        method: 'GET',
        headers: {
          'x-client': 'nestjs-undici',
        },
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it('POST via helper method', async () => {
    const response = await lastValueFrom(
      service.post('/users', {
        body: JSON.stringify({ name: 'Ada' }),
      }),
    );

    expect(response.statusCode).toBe(200);
    expect(requestMock).toHaveBeenCalledWith(
      'https://example.test/users',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Ada' }),
      }),
    );
  });
});
