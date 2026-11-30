import { Inject } from '@nestjs/common';

import {
  HTTP_MODULE_OPTIONS,
  UNDICI_INSTANCE_TOKEN,
} from '../constants/http.constants';

export const InjectHttpOptions = (): ParameterDecorator =>
  Inject(HTTP_MODULE_OPTIONS);

export const InjectUndici = (): ParameterDecorator =>
  Inject(UNDICI_INSTANCE_TOKEN);
