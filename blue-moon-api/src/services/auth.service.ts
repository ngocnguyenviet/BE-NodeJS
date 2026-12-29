import { prisma } from "../db/prisma.js";
import { AuthError } from "../errors/auth.error.js";
import { hashPassword, verifyPassword } from "../security/password.js";

export type AuthenticateAccountInput = {
    username: string;
    password: string;
};

export type AuthenticatedAccount = {
    id: string;
    username: string;
    displayName: string;
    role: string;
};

const dummyPasswordHash = await hashPassword(
    "Blue Moon dummy password for timing checks",
);

export async function authenticateAccount(
    input: AuthenticateAccountInput,
): Promise<AuthenticatedAccount> {
    const account = await prisma.userAccount.findUnique({
        where: {
            username: input.username,
        },
        select: {
            id: true,
            username: true,
            displayName: true,
            passwordHash: true,
            status: true,
            role: {
                select: {
                    code: true,
                },
            },
        },
    });

    const hashToVerify = account?.passwordHash ?? dummyPasswordHash;

    const passwordMatches = await verifyPassword(input.password, hashToVerify);

    if (
        account === null ||
        account.passwordHash === null ||
        !passwordMatches ||
        account.status !== "ACTIVE"
    ) {
        throw new AuthError();
    }
}
