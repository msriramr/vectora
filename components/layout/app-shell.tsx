import { Sidebar } from "./sidebar";
import { User } from "next-auth";

interface AppShellProps {
    children: React.ReactNode;
    user?: User;
}

export function AppShell({ children, user }: AppShellProps) {
    return (
        <div className="flex min-h-screen bg-slate-50/50">
            <Sidebar user={user} />
            <main className="flex-1 px-4 py-8 md:ml-64 md:px-8">
                {children}
            </main>
        </div>
    );
}
