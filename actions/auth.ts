"use server";

import { signIn } from "@/auth";
import { AuthError } from "next-auth";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();

const RegisterSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email"),
    password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function authenticate(
    prevState: string | undefined,
    formData: FormData
) {
    try {
        await signIn("credentials", formData);
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case "CredentialsSignin":
                    return "Invalid credentials.";
                default:
                    return "Something went wrong.";
            }
        }
        throw error;
    }
}

export async function register(
    prevState: string | undefined,
    formData: FormData
) {
    const validatedFields = RegisterSchema.safeParse(
        Object.fromEntries(formData.entries())
    );

    if (!validatedFields.success) {
        return "Invalid fields. Failed to register.";
    }

    const { email, password, name } = validatedFields.data;

    try {
        const existingUser = await prisma.parentAccount.findUnique({
            where: { email },
        });

        if (existingUser) {
            return "Email already in use.";
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await prisma.parentAccount.create({
            data: {
                name,
                email,
                password: hashedPassword,
            },
        });

        // We don't automatically sign in; user has to log in. 
        // Or we could try to sign them in, but standard flow often redirects to login.
        return "success";
    } catch (error) {
        console.error("Registration error:", error);
        return "Failed to register.";
    }
}
