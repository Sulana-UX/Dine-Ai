import { ThemeProvider } from "@/providers/ThemeProvider";
import SuspensionGuard from "@/components/SuspensionGuard";

export default function ChefLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <SuspensionGuard />
      <div className="h-screen overflow-hidden">{children}</div>
    </ThemeProvider>
  );
}
