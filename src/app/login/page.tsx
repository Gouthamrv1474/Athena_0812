import { LoginForm } from "@/components/auth/login-form";
import { SandozLockup } from "@/components/layout/brand-mark";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-navy-900 px-5">
      <div className="w-full max-w-sm rounded-2xl bg-card p-7 shadow-xl">
        <h1 className="sr-only">Sign in to Athena</h1>
        <SandozLockup tone="dark" subtitle="Forecast governance demo" />
        <p className="mt-5 text-sm text-muted-foreground">Sign in to view the demo.</p>
        <LoginForm />
      </div>
    </main>
  );
}
