// Framework-free: safe to import from any domain layer.
// error_code = MM TT DD (module, error type, data), e.g. "014001".

export const ErrorModule = {
  System: '00',
  Auth: '01',
  User: '02',
  Role: '03',
  Module: '04',
} as const;

// TT is the HTTP status without its middle digit: 409 -> "49".
// 429 would be "49" too, so it drops the last digit instead: "42".
// error_message is deliberately generic; the real reason goes to the logs only.
export const ErrorType = {
  BadRequest: { code: '40', status: 400, message: 'Bad request' },
  Unauthorized: { code: '41', status: 401, message: 'Unauthorized' },
  Forbidden: { code: '43', status: 403, message: 'Forbidden' },
  NotFound: { code: '44', status: 404, message: 'Not found' },
  Conflict: { code: '49', status: 409, message: 'Conflict' },
  TooManyRequests: { code: '42', status: 429, message: 'Too many requests' },
  Internal: { code: '50', status: 500, message: 'Internal server error' },
  Unavailable: { code: '53', status: 503, message: 'Service unavailable' },
  Timeout: { code: '54', status: 504, message: 'Gateway timeout' },
} as const;

type Module = (typeof ErrorModule)[keyof typeof ErrorModule];
type Type = (typeof ErrorType)[keyof typeof ErrorType];

const code = (module: Module, type: Type, data: string): string =>
  `${module}${type.code}${data}`;

const { System, Auth, User, Role, Module: AppModule } = ErrorModule;

// The single registry of every error_code.
export const Errors = {
  system: {
    badRequest: code(System, ErrorType.BadRequest, '00'),
    notFound: code(System, ErrorType.NotFound, '00'),
    internal: code(System, ErrorType.Internal, '00'),
    unavailable: code(System, ErrorType.Unavailable, '00'),
    timeout: code(System, ErrorType.Timeout, '00'),
  },
  // data: 01 email or password, 02 access token, 03 permission, 04 refresh token,
  // 06 current password
  auth: {
    invalidLogin: code(Auth, ErrorType.BadRequest, '01'),
    invalidCredentials: code(Auth, ErrorType.Unauthorized, '01'),
    invalidToken: code(Auth, ErrorType.Unauthorized, '02'),
    forbidden: code(Auth, ErrorType.Forbidden, '03'),
    invalidRefreshToken: code(Auth, ErrorType.Unauthorized, '04'),
    wrongPassword: code(Auth, ErrorType.BadRequest, '06'),
    tooManyAttempts: code(Auth, ErrorType.TooManyRequests, '01'),
  },
  // data: 01 email, 02 first or last name, 03 id, 04 password
  user: {
    invalidEmail: code(User, ErrorType.BadRequest, '01'),
    invalidName: code(User, ErrorType.BadRequest, '02'),
    invalidId: code(User, ErrorType.BadRequest, '03'),
    invalidPassword: code(User, ErrorType.BadRequest, '04'),
    emailTaken: code(User, ErrorType.Conflict, '01'),
    notFound: code(User, ErrorType.NotFound, '03'),
  },
  // data: 01 name, 02 permission, 03 users of the role, 04 id
  role: {
    invalidName: code(Role, ErrorType.BadRequest, '01'),
    invalidPermission: code(Role, ErrorType.BadRequest, '02'),
    invalidId: code(Role, ErrorType.BadRequest, '04'),
    builtIn: code(Role, ErrorType.Forbidden, '01'),
    notFound: code(Role, ErrorType.NotFound, '01'),
    nameTaken: code(Role, ErrorType.Conflict, '01'),
    inUse: code(Role, ErrorType.Conflict, '03'),
  },
  // data: 01 code
  module: {
    core: code(AppModule, ErrorType.Forbidden, '01'),
    notFound: code(AppModule, ErrorType.NotFound, '01'),
  },
} as const;

export class AppError extends Error {
  readonly status: number;
  readonly publicMessage: string;

  constructor(
    readonly errorCode: string,
    // Internal reason, for logs. Never send it to a client.
    readonly detail: string,
  ) {
    super(detail);
    this.name = 'AppError';
    const type =
      Object.values(ErrorType).find(
        (item) => item.code === errorCode.slice(2, 4),
      ) ?? ErrorType.Internal;
    this.status = type.status;
    this.publicMessage = `${type.message}, please try again`;
  }
}
