"use strict";

import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SignOutButtonProps {
    className?: string;
}

export function SignOutButton({ className }: SignOutButtonProps) {
    return (
        <form
            action={async () => {
                "use server";
                await signOut();
            }}
            className="w-full"
        >
            <Button variant="ghost" size="sm" className={cn("w-full", className)}>
                Sign Out
            </Button>
        </form>
    );
}
