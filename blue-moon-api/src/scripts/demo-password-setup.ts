import "dotenv/config";
import { prisma } from "../db/prisma.js";
import { hashPassword } from "../security/password.js";

class DemoPasswordSetupError extends Error {}

function getRequiredPassword(variableName: string): string {
    const value = process.env[variableName];

    if (value === undefined || value.length === 0) {
        throw new DemoPasswordSetupError(`${variableName} is required`);
    }

    return value;
}

async function ensureDemoPassword(
    username: string,
    password: string,
): Promise<void> {
    const account = await prisma.userAccount.findUnique({
        where: { username },
        select: {
            id: true,
            passwordHash: true,
        },
    });

    if (account === null) {
        throw new DemoPasswordSetupError(`Demo account not found: ${username}`);
    }
    if (account.passwordHash !== null) {
        console.log(`Skipped ${username}: password already exists`);
        return;
    }

    const passwordHash = await hashPassword(password);

    const updated = await prisma.userAccount.updateMany({
        where: {
            id: account.id,
            passwordHash: null,
        },
        data: {
            passwordHash,
        },
    });

    if (updated.count !== 1) {
        console.log(`Skipped ${username}: account changed before update`);
        return;
    }

    console.log(`Password initialized: ${username}`);
}

async function main(): Promise<void> {
    try {
        const inputs = [
            {
                username: "admin_a",
                password: getRequiredPassword("DEMO_ADMIN_PASSWORD"),
            },
            {
                username: "homeowner_a",
                password: getRequiredPassword("DEMO_HOMEOWNER_A_PASSWORD"),
            },
            {
                username: "homeowner_b",
                password: getRequiredPassword("DEMO_HOMEOWNER_B_PASSWORD"),
            },
        ];

        for (const input of inputs) {
            await ensureDemoPassword(input.username, input.password);
        }
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error: unknown) => {
    if (error instanceof DemoPasswordSetupError) {
        console.log("Demo password setup failed: ", error.message);
    } else {
        console.error(
            "Demo password setup failed",
            error instanceof Error ? error.name : "UnknownError",
        );
    }
    process.exitCode = 1;
});
