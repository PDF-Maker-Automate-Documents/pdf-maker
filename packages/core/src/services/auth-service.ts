import { ConflictError, UnauthorizedError, ValidationError } from "../errors.js";
import type { AuthProvider, EmailProvider, UserRepository } from "../ports/index.js";
import type { LoginInput, RegisterInput } from "../schemas.js";
import { DEMO_USER_EMAIL, type Principal, type PublicUser, type User } from "../types.js";

export interface AuthServiceOptions {
  allowDemoUser?: boolean;
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    google: {
      connected: Boolean(user.google?.refreshTokenEnc),
      email: user.google?.email ?? null,
    },
  };
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly auth: AuthProvider,
    private readonly email: EmailProvider,
    private readonly options: AuthServiceOptions = {},
  ) {}

  async userCount(): Promise<number> {
    return this.users.count();
  }

  async deleteDemoUser(): Promise<boolean> {
    return this.users.deleteByEmail(DEMO_USER_EMAIL);
  }

  async register(input: RegisterInput): Promise<{ user: PublicUser; token: string }> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictError("An account with this email already exists");
    }
    if (input.password.length < 8) {
      throw new ValidationError("Password must be at least 8 characters");
    }

    const passwordHash = await this.auth.hashPassword(input.password);
    const user = await this.users.create({
      email,
      passwordHash,
      name: input.name.trim(),
    });

    await this.email.send({
      to: user.email,
      subject: "Welcome to PDF Maker",
      text: `Hi ${user.name},\n\nYour PDF Maker account is ready.\n`,
    });

    const token = await this.auth.signSession({ userId: user.id, email: user.email });
    return { user: toPublicUser(user), token };
  }

  async login(input: LoginInput): Promise<{ user: PublicUser; token: string }> {
    const email = input.email.trim().toLowerCase();
    if (this.options.allowDemoUser === false && email === DEMO_USER_EMAIL) {
      throw new UnauthorizedError("Invalid email or password");
    }
    const user = await this.users.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError("Invalid email or password");
    }
    const ok = await this.auth.verifyPassword(input.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedError("Invalid email or password");
    }
    const token = await this.auth.signSession({ userId: user.id, email: user.email });
    return { user: toPublicUser(user), token };
  }

  async me(principal: Principal): Promise<PublicUser> {
    const user = await this.users.findById(principal.userId);
    if (!user) {
      throw new UnauthorizedError("Account not found");
    }
    return toPublicUser(user);
  }
}
