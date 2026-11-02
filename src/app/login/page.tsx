import { LoginForm } from "@/components/auth/login-form";
import { BrandMark } from "@/components/layout/brand-mark";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-navy-900 px-5">
      <div className="w-full max-w-sm rounded-2xl bg-card p-7 shadow-xl">
        <div className="flex items-center gap-3">
          <BrandMark />
          <div className="leading-tight">
            <p className="text-lg font-semibold tracking-tight text-navy-900">Sandoz Athena</p>
            <p className="text-xs text-muted-foreground">Forecast governance demo</p>
          </div>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">Sign in to view the demo.</p>
        <LoginForm />
      </div>
    </main>
  );
}
