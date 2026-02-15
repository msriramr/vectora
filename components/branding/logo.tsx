import { LucideProps } from "lucide-react";

export function Logo({ className, ...props }: LucideProps) {
    return (
        <div className={`flex items-center gap-2 ${className}`}>
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-8 w-8 text-emerald-600"
                {...props}
            >
                <path d="M22 2L11 13" />
                <path d="M22 2L15 22L11 13L2 13" />
            </svg>
            <span className="text-xl font-bold tracking-tight text-slate-900">
                Vectora
            </span>
        </div>
    );
}
