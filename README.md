# NestJS Undici

[![npm version](https://badge.fury.io/js/nestjs-undici.svg)](https://badge.fury.io/js/nestjs-undici)
[![Running Code Coverage](https://github.com/hebertcisco/nestjs-undici/actions/workflows/coverage.yml/badge.svg)](https://github.com/hebertcisco/nestjs-undici/actions/workflows/coverage.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**NestJS Undici** is a modern, high-performance HTTP client module for NestJS built on top of [@nodejs/undici](https://github.com/nodejs/undici).

## Features

- Built on [@nodejs/undici](https://github.com/nodejs/undici) (v7 & v8) and NestJS (v10, v11 & v12)
- Dual **ESM** and **CommonJS** package output with strict TypeScript declarations
- Powered by NestJS `ConfigurableModuleBuilder` with `isGlobal`, `register`, and `registerAsync`
- Custom injection decorators: `@InjectHttpOptions()` and `@InjectUndici()`
- Typed HTTP verb helpers: `get`, `post`, `put`, `patch`, `delete`, `head`, and `request`
- Automatic `AbortController` cancellation on RxJS `Observable` unsubscribe
- Optional `baseUrl` resolution, non-mutating header merging, and request/response/error hooks
- Graceful `OnModuleDestroy` dispatcher cleanup via `closeDispatcherOnDestroy`

## Requirements

- Node.js `>= 22.19.0`
- NestJS `^10.0.0 || ^11.0.0 || ^12.0.0`
- Undici `^7.0.0 || ^8.0.0`
- RxJS `^7.0.0`

## Installation

```bash
npm install nestjs-undici undici rxjs
```

## Quick Start

1. Register `HttpModule` in your application module:

```typescript
import { Module } from '@nestjs/common';
import { HttpModule } from 'nestjs-undici';

@Module({
  imports: [
    HttpModule.register({
      isGlobal: true,
      baseUrl: 'https://api.example.com',
      headers: {
        'User-Agent': 'NestJS-Undici',
      },
    }),
  ],
})
export class AppModule {}
```

2. Inject and use `HttpService`:

```typescript
import { Injectable } from '@nestjs/common';
import { HttpService } from 'nestjs-undici';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class UsersService {
  constructor(private readonly httpService: HttpService) {}

  async getUsers() {
    const response = await lastValueFrom(this.httpService.get('/users'));
    return response.body.json();
  }

  async createUser(payload: { name: string }) {
    const response = await lastValueFrom(
      this.httpService.post('/users', {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    );
    return response.body.json();
  }
}
```

## Configuration

### Synchronous (`HttpModule.register`)

```typescript
import { Agent } from 'undici';
import { HttpModule } from 'nestjs-undici';

HttpModule.register({
  isGlobal: true,
  baseUrl: 'https://api.example.com',
  headers: {
    'content-type': 'application/json',
  },
  dispatcher: new Agent({
    connect: { timeout: 5000 },
  }),
  closeDispatcherOnDestroy: true,
  hooks: {
    onRequest: context => {
      // inspect or transform context.url / context.options
      return context;
    },
    onResponse: (response, _context) => response,
    onError: (error, _context) => {
      // observe errors
    },
  },
});
```

### Asynchronous (`HttpModule.registerAsync`)

```typescript
HttpModule.registerAsync({
  isGlobal: true,
  imports: [ConfigModule],
  useFactory: async (configService: ConfigService) => ({
    baseUrl: configService.get<string>('API_URL'),
    headers: {
      authorization: `Bearer ${configService.get<string>('API_KEY')}`,
    },
  }),
  inject: [ConfigService],
});
```

### Custom Injection Decorators

```typescript
import { Injectable } from '@nestjs/common';
import {
  InjectHttpOptions,
  InjectUndici,
  type HttpModuleOptions,
} from 'nestjs-undici';

@Injectable()
export class DiagnosticsService {
  constructor(
    @InjectHttpOptions() private readonly options: HttpModuleOptions,
    @InjectUndici() private readonly undiciOptions: HttpModuleOptions,
  ) {}
}
```

### Cancellation with RxJS

Unsubscribing from any `Observable` returned by `HttpService` automatically aborts the underlying Undici request via `AbortController`. If you also pass your own `signal`, both signals are combined with `AbortSignal.any`.

## License

MIT — see [LICENSE](LICENSE).
