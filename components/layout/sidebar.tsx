import Link from "next/link";
import { LayoutDashboard, Users, GraduationCap, Settings } from "lucide-react";
import { Logo } from "@/components/branding/logo";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { User } from "next-auth";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarProps {
    user?: User;
}

export function Sidebar({ user }: SidebarProps) {
    return (
        <aside className="hidden h-screen w-64 flex-col border-r bg-slate-50 md:flex fixed left-0 top-0 overflow-y-auto">
            <div className="p-6">
                <Logo />
                <p className="mt-1 text-xs font-medium text-slate-500">
                    Academic Optimizer
                </p>
            </div>

            <nav className="flex-1 space-y-1 px-4 py-2">
                <Link
                    href="/"
                    className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start")}
                >
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    Dashboard
                </Link>
                <div className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start opacity-50 cursor-not-allowed")}>
                    <GraduationCap className="mr-2 h-4 w-4" />
                    Academic Plan
                </div>
                <div className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start opacity-50 cursor-not-allowed")}>
                    <Users className="mr-2 h-4 w-4" />
                    Students
                </div>
                <div className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start opacity-50 cursor-not-allowed")}>
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                </div>
            </nav>

            <div className="border-t p-4">
                {user && (
                    <div className="mb-4 flex items-center gap-3 px-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 font-medium">
                            {user.name?.[0] || "U"}
                        </div>
                        <div className="overflow-hidden">
                            <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
                            <p className="truncate text-xs text-slate-500">{user.email}</p>
                        </div>
                    </div>
                )}
                <div className="w-full">
                    <SignOutButton className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50" />
                </div>
            </div>
        </aside>
    );
}
