import type { NextAuthOptions } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import { PrismaAdapter } from "@auth/prisma-adapter";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";
import TwitterProvider from "next-auth/providers/twitter";
import LinkedInProvider from "next-auth/providers/linkedin";
import DiscordProvider from "next-auth/providers/discord";
import EmailProvider from "next-auth/providers/email";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { notifyNewMember } from "@/lib/notify";

const ADMIN_EMAIL = "the_subsaharan@proton.me";

// Roles are re-read from the database at least this often, so a change
// (for example a demotion) takes effect within a few minutes.
const ROLE_REFRESH_MS = 5 * 60 * 1000;

// A social login is only linked to an existing account with the same email when the
// provider vouches that the email really belongs to that person.
function providerVouchesForEmail(provider: string, profile: unknown): boolean {
  const p = (profile ?? {}) as Record<string, unknown>;
  switch (provider) {
    case "google":
      return p.email_verified === true;
    case "discord":
      return p.verified === true;
    case "linkedin":
      return p.email_verified !== false;
    case "github":
      return true; // GitHub only hands over verified addresses
    default:
      return false; // X (Twitter) and anything else
  }
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // signed out after 8 hours without activity
    updateAge: 15 * 60, // renewed while the person stays active
  },
  providers: [
    EmailProvider({
      server: process.env.EMAIL_SERVER || {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT || 465),
        secure: Number(process.env.EMAIL_SERVER_PORT || 465) === 465,
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
      },
      from: process.env.EMAIL_FROM || "onboarding@resend.dev",
    }),
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        // Admin signs in by magic link only
        if (email === ADMIN_EMAIL) return null;

        const user = await prisma.user.findFirst({
          where: { email: { equals: email, mode: "insensitive" } },
        });
        if (!user?.passwordHash) return null;
        if (user.role === "ADMIN" || user.username === "RG000") return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        return ok
          ? { id: user.id, email: user.email, name: user.name }
          : null;
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
    TwitterProvider({
      clientId: process.env.TWITTER_CLIENT_ID!,
      clientSecret: process.env.TWITTER_CLIENT_SECRET!,
      version: "2.0",
    }),
    LinkedInProvider({
      clientId: process.env.LINKEDIN_CLIENT_ID!,
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET!,
    }),
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET!,
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!user.email) return true;

      const normalizedEmail = user.email.trim().toLowerCase();

      const existingUser = await prisma.user.findFirst({
        where: {
          email: {
            equals: normalizedEmail,
            mode: "insensitive",
          },
        },
      });

      // The admin account can only sign in with an emailed link.
      const isAdminAccount =
        normalizedEmail === ADMIN_EMAIL ||
        existingUser?.role === "ADMIN" ||
        existingUser?.username === "RG000";

      if (isAdminAccount && account?.provider && account.provider !== "email") {
        return false;
      }

      if (
        existingUser &&
        account &&
        account.provider !== "email" &&
        account.provider !== "credentials"
      ) {
        // Is this exact social account already attached to someone?
        const linked = await prisma.account.findUnique({
          where: {
            provider_providerAccountId: {
              provider: account.provider,
              providerAccountId: account.providerAccountId,
            },
          },
        });

        if (!linked) {
          // Only attach it to the existing account if the provider vouches for the email.
          if (!providerVouchesForEmail(account.provider, profile)) {
            return false;
          }

          await prisma.account.create({
            data: {
              userId: existingUser.id,
              type: account.type,
              provider: account.provider,
              providerAccountId: account.providerAccountId,
              access_token: account.access_token,
              refresh_token: account.refresh_token,
              expires_at: account.expires_at,
              token_type: account.token_type,
              scope: account.scope,
              id_token: account.id_token,
              session_state: account.session_state,
            },
          });
        }
      }

      return true;
    },

    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id;
        if (user.email) {
          token.email = user.email.trim().toLowerCase();
        }
      }

      if (!token.id && token.email) {
        const byEmail = await prisma.user.findFirst({
          where: {
            email: {
              equals: String(token.email).trim().toLowerCase(),
              mode: "insensitive",
            },
          },
        });
        if (byEmail) {
          token.id = byEmail.id;
          token.email = byEmail.email?.toLowerCase() ?? token.email;
        }
      }

      const stale = Date.now() - Number(token.checkedAt ?? 0) > ROLE_REFRESH_MS;

      if (token.id && (user || trigger === "update" || !token.role || stale)) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
        });
        if (dbUser) {
          const dbClientNumberStr =
            dbUser.clientNumber !== null && dbUser.clientNumber !== undefined
              ? String(dbUser.clientNumber)
              : null;

          // Admin means the ADMIN role or the admin email. A username is never enough.
          const isAdminAccount =
            dbUser.role === "ADMIN" ||
            dbUser.email?.trim().toLowerCase() === ADMIN_EMAIL;

          token.role = isAdminAccount ? "ADMIN" : dbUser.role ?? "CLIENT";
          token.clientNumber =
            dbClientNumberStr ?? (isAdminAccount ? "RG000" : null);
          token.username = dbUser.username ?? null;
          token.profileComplete = isAdminAccount
            ? true
            : Boolean(dbUser.profileComplete);
          token.email = dbUser.email?.toLowerCase() ?? token.email;
        }
        token.checkedAt = Date.now();
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.email = (token.email as string) ?? session.user.email;
        session.user.role = (token.role as string) ?? "CLIENT";
        // @ts-expect-error custom session field
        session.user.clientNumber = (token.clientNumber as string | null) ?? null;
        // @ts-expect-error custom session field
        session.user.username = (token.username as string | null) ?? null;
        session.user.profileComplete = Boolean(token.profileComplete);
      }
      return session;
    },

    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) {
        return `${baseUrl}${url}`;
      }
      try {
        const parsed = new URL(url);
        if (parsed.origin === baseUrl) {
          return url;
        }
      } catch {
        // Fall through
      }
      // Default to hub — admin redirect is handled by onboarding page role check
      return `${baseUrl}/hub`;
    },
  },

  events: {
    // Runs once, when a brand-new account is created
    async createUser({ user }) {
      await notifyNewMember({ email: user.email, name: user.name });
    },
  },
};